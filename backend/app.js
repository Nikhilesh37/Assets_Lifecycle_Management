import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/error-handler.js';
import { assetRouter } from './routes/asset.routes.js';
import { employeeRouter } from './routes/employee.routes.js';
import { healthRouter } from './routes/health.routes.js';

export const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', healthRouter);
app.use('/api/employees', employeeRouter);
app.use('/api/assets', assetRouter);
app.use(errorHandler);
