import { checkDatabaseConnection } from '../services/health.service.js';

export async function getHealth(_request, response) {
  try {
    await checkDatabaseConnection();
  } catch (error) {
    console.error('Database health check failed:', error.code ?? error.name);
    return response.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }

  return response.status(200).json({ status: 'ok', database: 'connected' });
}
