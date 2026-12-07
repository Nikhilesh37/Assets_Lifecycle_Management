import { ZodError } from 'zod';
import { ServiceError } from '../services/service-error.js';

const serviceStatuses = {
  CONFLICT: 409,
  DELETE_UNAVAILABLE: 503,
  EMPLOYEE_WRITE_UNAVAILABLE: 503,
  NOT_FOUND: 404,
  SAME_CATEGORY_ASSIGNMENT: 409,
};

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return response.status(400).json({
      error: 'Invalid request.',
      details: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    });
  }

  if (error instanceof ServiceError) {
    const body = { error: error.message };
    if (error.code === 'SAME_CATEGORY_ASSIGNMENT') body.code = error.code;
    if (error.details) body.details = error.details;

    return response.status(serviceStatuses[error.code]).json(body);
  }

  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Request body contains malformed JSON.' });
  }

  if (error.expose && error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ error: error.message });
  }

  console.error('API request failed:', error.code ?? error.name);
  return response.status(500).json({ error: 'Internal server error.' });
}
