import { pool } from '../config/db.js';

export async function checkDatabaseConnection() {
  // A round trip checks that the database can respond even when the pool already exists.
  await pool.query({ sql: 'SELECT 1', timeout: 3000 });
}
