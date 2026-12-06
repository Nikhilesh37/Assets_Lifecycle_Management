import mysql from 'mysql2/promise';
import { env } from './env.js';

const isLoopback = ['127.0.0.1', 'localhost', '::1'].includes(env.DB_HOST);

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  // Stock local MySQL can require a key exchange on the first password login.
  allowPublicKeyRetrieval: isLoopback && env.DB_LOCAL_ALLOW_PUBLIC_KEY_RETRIEVAL,
  connectionLimit: 10,
  connectTimeout: 3000,
});
