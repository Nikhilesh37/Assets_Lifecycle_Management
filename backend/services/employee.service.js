import { pool } from '../config/db.js';
import { ServiceError } from './service-error.js';

export async function listEmployees() {
  const [employees] = await pool.query(
    'SELECT id, full_name, email, created_at FROM employees ORDER BY id',
  );

  return employees;
}

export async function createEmployee({ full_name, email }) {
  try {
    const [result] = await pool.execute(
      'INSERT INTO employees (full_name, email) VALUES (?, ?)',
      [full_name, email],
    );

    const [[employee]] = await pool.execute(
      'SELECT id, full_name, email, created_at FROM employees WHERE id = ?',
      [result.insertId],
    );

    return employee;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ServiceError('CONFLICT', 'An employee with this email already exists.');
    }

    throw error;
  }
}
