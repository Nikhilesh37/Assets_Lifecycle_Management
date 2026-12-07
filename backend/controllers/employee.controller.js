import { createEmployee, listEmployees, removeEmployee, updateEmployee } from '../services/employee.service.js';
import { employeeBody, employeeCreateBody, employeeParams } from '../validators/employee.validators.js';

export async function getEmployees(_request, response) {
  response.json(await listEmployees());
}

export async function postEmployee(request, response) {
  const employee = await createEmployee(employeeCreateBody.parse(request.body));

  response.status(201).json(employee);
}

export async function putEmployee(request, response) {
  const { id } = employeeParams.parse(request.params);
  const employee = await updateEmployee(id, employeeBody.parse(request.body));
  response.json(employee);
}

export async function deleteEmployee(request, response) {
  const { id } = employeeParams.parse(request.params);
  await removeEmployee(id);
  response.status(204).end();
}
