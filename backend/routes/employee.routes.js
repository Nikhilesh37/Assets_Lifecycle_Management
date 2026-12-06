import { Router } from 'express';
import { getEmployees, postEmployee } from '../controllers/employee.controller.js';

export const employeeRouter = Router();

employeeRouter.get('/', getEmployees);
employeeRouter.post('/', postEmployee);
