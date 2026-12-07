import { pool } from '../config/db.js';
import { assetCategoryKey, canonicalAssetCategory } from '../domain/asset-category.js';
import { AssetStatus } from '../domain/asset-status.js';
import { validateAssetTransition } from './asset-lifecycle.js';
import { ServiceError } from './service-error.js';

const assetColumns = 'id, serial_number, name, category, status, assigned_employee_id, created_at';
const canDeleteAsset = `(
  assets.status = '${AssetStatus.AVAILABLE}'
  AND EXISTS (
    SELECT 1 FROM asset_history AS h WHERE h.asset_id = assets.id AND h.event_type = 'CREATED'
  )
  AND NOT EXISTS (
    SELECT 1 FROM asset_history AS h WHERE h.asset_id = assets.id AND h.event_type <> 'CREATED'
  )
) AS can_delete`;
const assetResponseColumns = `${assetColumns}, ${canDeleteAsset}`;

const assignmentLockKey = "SHA2(CONCAT(DATABASE(), ':asset-lifecycle:assignment:', ?), 256)";

async function withTransaction(work, employeeId = null) {
  const connection = await pool.getConnection();
  let assignmentLocked = false;
  let connectionReusable = true;

  try {
    if (employeeId !== null) {
      // Serialize assignments to the same employee, including assignments of different asset rows.
      const [[{ acquired }]] = await connection.execute(
        `SELECT GET_LOCK(${assignmentLockKey}, 5) AS acquired`,
        [employeeId],
      );

      if (acquired !== 1) {
        throw new ServiceError('CONFLICT', 'Another assignment for this employee is in progress. Try again.');
      }

      assignmentLocked = true;
    }

    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      connectionReusable = false;
      console.error('Asset transaction rollback failed:', rollbackError.code);
    }

    throw error;
  } finally {
    if (assignmentLocked && connectionReusable) {
      try {
        // Named locks outlive transactions and must be released before returning the connection to the pool.
        await connection.execute(`SELECT RELEASE_LOCK(${assignmentLockKey})`, [employeeId]);
      } catch (releaseError) {
        connectionReusable = false;
        console.error('Asset assignment lock release failed:', releaseError.code);
      }
    }

    if (connectionReusable) {
      connection.release();
    } else {
      connection.destroy();
    }
  }
}

function formatAsset(asset) {
  return {
    ...asset,
    category: canonicalAssetCategory(asset.category) ?? asset.category,
    can_delete: Boolean(asset.can_delete),
  };
}

async function findAsset(id, connection = pool, lock = false) {
  const columns = lock ? assetColumns : assetResponseColumns;
  const sql = `SELECT ${columns} FROM assets WHERE id = ?`;
  const [[asset]] = await connection.execute(lock ? `${sql} FOR UPDATE` : sql, [id]);

  if (!asset) {
    throw new ServiceError('NOT_FOUND', `Asset ${id} was not found.`);
  }

  return formatAsset(asset);
}

async function recordHistory(connection, { assetId, employeeId, eventType, fromStatus, toStatus, notes }) {
  await connection.execute(
    `INSERT INTO asset_history (asset_id, employee_id, event_type, from_status, to_status, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [assetId, employeeId, eventType, fromStatus, toStatus, notes],
  );
}

function throwAssetWriteError(error) {
  if (error.code === 'ER_DUP_ENTRY') {
    throw new ServiceError('CONFLICT', 'An asset with this serial number already exists.');
  }

  throw error;
}

export async function listAssets({ status, category }) {
  const statusFilter = status ? 'WHERE status = ?' : '';
  const [assets] = await pool.execute(
    `SELECT ${assetResponseColumns} FROM assets ${statusFilter} ORDER BY id`,
    status ? [status] : [],
  );

  if (category === undefined) return assets.map(formatAsset);

  const categoryKey = assetCategoryKey(category);
  return assets.filter((asset) => assetCategoryKey(asset.category) === categoryKey).map(formatAsset);
}

export async function getAsset(id) {
  return findAsset(id);
}

export async function createAsset({ serial_number, name, category }) {
  try {
    return await withTransaction(async (connection) => {
      const [result] = await connection.execute(
        'INSERT INTO assets (serial_number, name, category, status) VALUES (?, ?, ?, ?)',
        [serial_number, name, category, AssetStatus.AVAILABLE],
      );

      await recordHistory(connection, {
        assetId: result.insertId,
        employeeId: null,
        eventType: 'CREATED',
        fromStatus: null,
        toStatus: AssetStatus.AVAILABLE,
        notes: null,
      });

      return findAsset(result.insertId, connection);
    });
  } catch (error) {
    throwAssetWriteError(error);
  }
}

export async function updateAsset(id, { serial_number, name, category }) {
  try {
    return await withTransaction(async (connection) => {
      await findAsset(id, connection, true);
      await connection.execute(
        'UPDATE assets SET serial_number = ?, name = ?, category = ? WHERE id = ?',
        [serial_number, name, category, id],
      );

      return findAsset(id, connection);
    });
  } catch (error) {
    throwAssetWriteError(error);
  }
}

async function checkAssignee(connection, asset, employeeId, confirmed) {
  const [[employee]] = await connection.execute(
    'SELECT id, full_name FROM employees WHERE id = ? AND removed_at IS NULL FOR SHARE',
    [employeeId],
  );

  if (!employee) {
    throw new ServiceError('NOT_FOUND', `Employee ${employeeId} was not found.`);
  }

  if (confirmed) return;

  // Apply the same category rules to rows saved before validation was introduced.
  const [assignedAssets] = await connection.execute(
    `SELECT name, serial_number, category
     FROM assets
     WHERE assigned_employee_id = ? AND status = ?
     ORDER BY id`,
    [employeeId, AssetStatus.ASSIGNED],
  );
  const categoryKey = assetCategoryKey(asset.category);
  const existing = assignedAssets.find((assigned) => assetCategoryKey(assigned.category) === categoryKey);

  if (existing) {
    throw new ServiceError(
      'SAME_CATEGORY_ASSIGNMENT',
      `${employee.full_name} already has an asset in the ${asset.category} category (${existing.name}, ${existing.serial_number}).`,
    );
  }
}

export async function changeAssetLifecycle(id, action, input) {
  const assignee = action === 'assign' ? input.employee_id : null;

  return withTransaction(async (connection) => {
    // Validate against the locked row so concurrent actions cannot use the same old state.
    const asset = await findAsset(id, connection, true);

    const transition = validateAssetTransition(asset.status, action, input);

    if (!transition) {
      throw new ServiceError('CONFLICT', `Cannot ${action} asset ${id} while its status is ${asset.status}.`);
    }

    const { status, eventType } = transition;
    if (assignee !== null) {
      await checkAssignee(connection, asset, assignee, input.confirm_same_category);
    }

    await connection.execute(
      'UPDATE assets SET status = ?, assigned_employee_id = ? WHERE id = ?',
      [status, assignee, id],
    );

    await recordHistory(connection, {
      assetId: id,
      employeeId: assignee ?? asset.assigned_employee_id,
      eventType,
      fromStatus: asset.status,
      toStatus: status,
      notes: input.notes ?? null,
    });

    return { ...asset, status, assigned_employee_id: assignee, can_delete: false };
  }, assignee);
}

export async function deleteAsset(id) {
  try {
    await withTransaction(async (connection) => {
      // Check the current status under the same row lock used by lifecycle actions.
      await findAsset(id, connection, true);
      const [[eligibility]] = await connection.execute(
        `SELECT ${canDeleteAsset} FROM assets WHERE id = ?`,
        [id],
      );

      if (!eligibility.can_delete) {
        throw new ServiceError('CONFLICT', 'Only available assets with creation-only history can be deleted.');
      }

      await connection.execute('DELETE FROM asset_history WHERE asset_id = ?', [id]);
      await connection.execute('DELETE FROM assets WHERE id = ?', [id]);
    });
  } catch (error) {
    if (error.code === 'ER_TABLEACCESS_DENIED_ERROR') {
      throw new ServiceError('DELETE_UNAVAILABLE', 'Asset deletion requires database DELETE permission on assets and asset_history.');
    }

    throw error;
  }
}

export async function listAssetHistory(id) {
  await findAsset(id);

  const [history] = await pool.execute(
    `SELECT CAST(h.id AS CHAR) AS id, h.asset_id, h.employee_id, e.full_name AS employee_name,
            h.event_type, h.from_status, h.to_status, h.notes, h.occurred_at
     FROM asset_history AS h
     LEFT JOIN employees AS e ON e.id = h.employee_id
     WHERE h.asset_id = ?
     ORDER BY h.occurred_at, h.id`,
    [id],
  );

  return history;
}
