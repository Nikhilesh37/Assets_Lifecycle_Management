import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const isTest = process.env.NODE_ENV === 'test';
const envFile = isTest ? '../.env.test' : '../.env';

// Resolve the file relative to the backend so launch location does not affect configuration.
dotenv.config({
  path: fileURLToPath(new URL(envFile, import.meta.url)),
  quiet: true,
});

const port = z.coerce.number().int().min(1).max(65535);
const databaseName = z.string().trim().min(1);
const envSchema = z.object({
  PORT: port.default(3000),
  DB_HOST: z.string().trim().min(1).default('127.0.0.1'),
  DB_PORT: port.default(3306),
  DB_USER: z.string().trim().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: isTest ? databaseName.regex(/^[a-z0-9_]+_test$/i) : databaseName,
  DB_LOCAL_ALLOW_PUBLIC_KEY_RETRIEVAL: z.stringbool().default(false),
});

// Test runs use dedicated settings even when development variables are present.
const source = isTest
  ? Object.fromEntries(Object.keys(envSchema.shape).map((key) => [key, process.env[`TEST_${key}`]]))
  : process.env;
const result = envSchema.safeParse(source);

if (!result.success) {
  const prefix = isTest ? 'TEST_' : '';
  const invalidKeys = result.error.issues.map((issue) => prefix + issue.path.join('.'));
  const testHint = isTest ? ' Set test credentials and use a database name ending in _test.' : '';
  throw new Error(`Missing or invalid environment variables: ${invalidKeys.join(', ')}.${testHint}`);
}

export const env = result.data;
