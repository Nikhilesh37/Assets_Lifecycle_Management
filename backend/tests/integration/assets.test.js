import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../../app.js';
import { pool } from '../../config/db.js';

const api = request(app);
let serialNumber;
let employeeEmail;
let fixtureSerials;

beforeEach(() => {
  const id = randomUUID();
  serialNumber = `test-${id}`;
  employeeEmail = `test-${id}@example.test`;
  fixtureSerials = new Set();
});

afterEach(async () => {
  // Delete only this test's fixtures, in foreign-key dependency order.
  for (const serial of fixtureSerials) {
    await pool.execute(
      `DELETE history FROM asset_history AS history
       JOIN assets AS asset ON asset.id = history.asset_id
       WHERE asset.serial_number = ?`,
      [serial],
    );
    await pool.execute('DELETE FROM assets WHERE serial_number = ?', [serial]);
  }

  await pool.execute('DELETE FROM employees WHERE email = ?', [employeeEmail]);
});

afterAll(async () => {
  await pool.end();
});

async function createAsset({ serial = serialNumber, category = 'Computers' } = {}) {
  fixtureSerials.add(serial);

  const { body } = await api.post('/api/assets')
    .send({ name: 'Test laptop', serial_number: serial, category })
    .expect(201);

  return body;
}

async function createEmployee() {
  const { body } = await api.post('/api/employees')
    .send({ full_name: 'Test employee', email: employeeEmail })
    .expect(201);

  return body;
}

async function getHistory(assetId) {
  const { body } = await api.get(`/api/assets/${assetId}/history`).expect(200);
  return body;
}

test('creates an available asset and logs its creation', async () => {
  const asset = await createAsset();

  expect(asset).toMatchObject({
    serial_number: serialNumber,
    status: 'AVAILABLE',
    assigned_employee_id: null,
  });

  const history = await getHistory(asset.id);
  expect(history).toHaveLength(1);
  expect(history[0]).toMatchObject({
    asset_id: asset.id,
    employee_id: null,
    event_type: 'CREATED',
    from_status: null,
    to_status: 'AVAILABLE',
  });
});

test('assigns an available asset to an employee and logs the assignee', async () => {
  const asset = await createAsset();
  const employee = await createEmployee();

  const { body } = await api.post(`/api/assets/${asset.id}/assign`)
    .send({ employee_id: employee.id })
    .expect(200);

  expect(body).toMatchObject({ status: 'ASSIGNED', assigned_employee_id: employee.id });

  const saved = await api.get(`/api/assets/${asset.id}`).expect(200);
  expect(saved.body).toMatchObject({ status: 'ASSIGNED', assigned_employee_id: employee.id });

  const history = await getHistory(asset.id);
  expect(history).toHaveLength(2);
  expect(history[1]).toMatchObject({
    employee_id: employee.id,
    employee_name: employee.full_name,
    event_type: 'ASSIGNED',
    from_status: 'AVAILABLE',
    to_status: 'ASSIGNED',
  });
});

test('rejects assigning an already assigned asset with 409', async () => {
  const asset = await createAsset();
  const employee = await createEmployee();
  const path = `/api/assets/${asset.id}/assign`;
  const assignment = { employee_id: employee.id };
  await api.post(path).send(assignment).expect(200);

  const { body } = await api.post(path).send(assignment).expect(409);

  expect(body.error).toMatch(/Cannot assign.*ASSIGNED/);
  expect((await getHistory(asset.id)).map((event) => event.event_type)).toEqual(['CREATED', 'ASSIGNED']);
});

test('rejects returning an unallocated asset with 409', async () => {
  const asset = await createAsset();

  const { body } = await api.post(`/api/assets/${asset.id}/return`)
    .send({ condition: 'GOOD' })
    .expect(409);

  expect(body.error).toMatch(/Cannot return.*AVAILABLE/);
  expect(await getHistory(asset.id)).toHaveLength(1);
});

test('rejects a duplicate serial number with 409', async () => {
  const asset = await createAsset();

  const { body } = await api.post('/api/assets')
    .send({ name: 'Duplicate laptop', serial_number: serialNumber, category: 'Computers' })
    .expect(409);

  expect(body.error).toMatch(/serial number already exists/);
  expect(await getHistory(asset.id)).toHaveLength(1);
});

test('makes an assigned asset available again after completing repair', async () => {
  const asset = await createAsset();
  const employee = await createEmployee();
  const path = `/api/assets/${asset.id}`;

  await api.post(`${path}/assign`).send({ employee_id: employee.id }).expect(200);
  const { body: inRepair } = await api.post(`${path}/repair`).expect(200);
  expect(inRepair).toMatchObject({ status: 'IN_REPAIR', assigned_employee_id: null });

  const { body: available } = await api.post(`${path}/complete-repair`)
    .send({ notes: 'Replaced the screen' })
    .expect(200);
  expect(available).toMatchObject({ status: 'AVAILABLE', assigned_employee_id: null });

  const { body: saved } = await api.get(path).expect(200);
  expect(saved).toMatchObject({ status: 'AVAILABLE', assigned_employee_id: null });
  await api.post(`${path}/complete-repair`).expect(409);

  const history = await getHistory(asset.id);
  expect(history.map(({ event_type }) => event_type)).toEqual([
    'CREATED', 'ASSIGNED', 'SENT_TO_REPAIR', 'REPAIR_COMPLETED',
  ]);
  expect(history[2]).toMatchObject({
    employee_id: employee.id,
    from_status: 'ASSIGNED',
    to_status: 'IN_REPAIR',
  });
  expect(history[3]).toMatchObject({
    employee_id: null,
    from_status: 'IN_REPAIR',
    to_status: 'AVAILABLE',
    notes: 'Replaced the screen',
  });

  await api.post(`${path}/assign`).send({ employee_id: employee.id }).expect(200);
});

test('warns before a second same-category assignment and accepts explicit confirmation', async () => {
  const employee = await createEmployee();
  const first = await createAsset();
  const second = await createAsset({ serial: `${serialNumber}-2`, category: 'computers' });
  const monitor = await createAsset({ serial: `${serialNumber}-3`, category: 'Monitors' });
  const assignment = { employee_id: employee.id };
  const secondAssignPath = `/api/assets/${second.id}/assign`;

  await api.post(`/api/assets/${first.id}/assign`).send(assignment).expect(200);
  await api.post(`/api/assets/${monitor.id}/assign`).send(assignment).expect(200);

  const { body: warning } = await api.post(secondAssignPath).send(assignment).expect(409);
  expect(warning.code).toBe('SAME_CATEGORY_ASSIGNMENT');
  expect(warning.error).toContain(employee.full_name);
  expect(warning.error).toContain(first.serial_number);

  const { body: unassigned } = await api.get(`/api/assets/${second.id}`).expect(200);
  expect(unassigned).toMatchObject({ status: 'AVAILABLE', assigned_employee_id: null });
  expect(await getHistory(second.id)).toHaveLength(1);

  const { body: assigned } = await api.post(secondAssignPath)
    .send({ ...assignment, confirm_same_category: true, notes: 'Approved second computer' })
    .expect(200);
  expect(assigned).toMatchObject({ status: 'ASSIGNED', assigned_employee_id: employee.id });
  expect((await getHistory(second.id))[1]).toMatchObject({
    event_type: 'ASSIGNED',
    notes: 'Approved second computer',
  });
});

test('warns on one of two concurrent same-category assignments', async () => {
  const employee = await createEmployee();
  const first = await createAsset();
  const second = await createAsset({ serial: `${serialNumber}-2` });
  const results = await Promise.all([first, second].map(({ id }) =>
    api.post(`/api/assets/${id}/assign`).send({ employee_id: employee.id }),
  ));

  expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
  expect(results.find(({ status }) => status === 409).body.code).toBe('SAME_CATEGORY_ASSIGNMENT');
});

test('allows another asset in the category after the previous one is returned', async () => {
  const employee = await createEmployee();
  const first = await createAsset();
  const second = await createAsset({ serial: `${serialNumber}-2` });
  const assignment = { employee_id: employee.id };

  await api.post(`/api/assets/${first.id}/assign`).send(assignment).expect(200);
  await api.post(`/api/assets/${first.id}/return`).send({ condition: 'GOOD' }).expect(200);
  await api.post(`/api/assets/${second.id}/assign`).send(assignment).expect(200);
});
