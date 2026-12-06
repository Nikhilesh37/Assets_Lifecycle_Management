import { createEmployee, listEmployees } from '../services/employee.service.js';
import { employeeBody } from '../validators/employee.validators.js';

export async function getEmployees(_request, response) {
  response.json(await listEmployees());
}

export async function postEmployee(request, response) {
  const employee = await createEmployee(employeeBody.parse(request.body));

  response.status(201).json(employee);
}
