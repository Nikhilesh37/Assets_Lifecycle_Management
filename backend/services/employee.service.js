import { pool } from '../config/db.js';
import { ServiceError } from './service-error.js';

const employeeColumns = 'id, full_name, email, created_at';

async function withEmployeeWrite(work) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      connection.destroy();
      console.error('Employee transaction rollback failed:', rollbackError.code);
    }

    if (error.code === 'ER_DUP_ENTRY') {
      const duplicateId = /\bPRIMARY['"]\s*$/i.test(error.sqlMessage ?? '');
      const field = duplicateId ? 'id' : 'email';
      const message = duplicateId ? 'This employee ID is already in use.' : 'An employee with this email already exists.';
      throw new ServiceError('CONFLICT', message, [{ field, message }]);
    }

    if (error.code === 'ER_TABLEACCESS_DENIED_ERROR') {
      throw new ServiceError('EMPLOYEE_WRITE_UNAVAILABLE', 'Employee changes require database write permission on employees.');
    }

    throw error;
  } finally {
    connection.release();
  }
}

async function findActiveEmployee(connection, id, lock = false) {
  const sql = `SELECT ${employeeColumns} FROM employees WHERE id = ? AND removed_at IS NULL`;
  const [[employee]] = await connection.execute(lock ? `${sql} FOR UPDATE` : sql, [id]);

  if (!employee) {
    throw new ServiceError('NOT_FOUND', `Employee ${id} was not found.`);
  }

  return employee;
}

export async function listEmployees() {
  const [employees] = await pool.query(
    `SELECT ${employeeColumns} FROM employees WHERE removed_at IS NULL ORDER BY id`,
  );

  return employees;
}

export function createEmployee({ id, full_name, email }) {
  return withEmployeeWrite(async (connection) => {
    const [result] = await connection.execute(
      'INSERT INTO employees (id, full_name, email) VALUES (?, ?, ?)',
      [id ?? null, full_name, email],
    );

    return findActiveEmployee(connection, id ?? result.insertId);
  });
}

export function updateEmployee(id, { full_name, email }) {
  return withEmployeeWrite(async (connection) => {
    await findActiveEmployee(connection, id, true);
    await connection.execute(
      'UPDATE employees SET full_name = ?, email = ? WHERE id = ?',
      [full_name, email, id],
    );

    return findActiveEmployee(connection, id);
  });
}

export function removeEmployee(id) {
  return withEmployeeWrite(async (connection) => {
    // Assignments share this employee row lock, so the check sees any assignment that committed first.
    await findActiveEmployee(connection, id, true);
    const [[assigned]] = await connection.execute(
      'SELECT id FROM assets WHERE assigned_employee_id = ? LIMIT 1',
      [id],
    );

    if (assigned) {
      throw new ServiceError('CONFLICT', 'Return this employee’s assigned assets before deleting them.');
    }

    await connection.execute('UPDATE employees SET removed_at = CURRENT_TIMESTAMP(6) WHERE id = ?', [id]);
  });
}
