export function formatEmployeeId(id) {
  return `EMP-${String(id).padStart(4, '0')}`;
}

function employeeNameInputError(name) {
  return /\p{N}/u.test(name) ? 'Full name cannot contain numbers.' : undefined;
}

// Match the employee API so form feedback and server validation accept the same addresses.
const employeeEmailPattern = /^(?=[^@]{1,64}@)[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function employeeEmailError(input) {
  const email = input.trim();

  if (!email) return 'Email address is required.';
  if (email.length > 254) return 'Email address must be 254 characters or fewer.';
  if (!employeeEmailPattern.test(email)) return 'Enter a valid email address.';
}

export const employeeFields = [
  {
    key: 'full_name',
    label: 'Full name',
    type: 'text',
    maxLength: 150,
    autoComplete: 'name',
    placeholder: 'e.g. Avery Morgan',
    validateInput: employeeNameInputError,
  },
  {
    key: 'email',
    label: 'Email address',
    type: 'email',
    autoComplete: 'email',
    placeholder: 'e.g. avery@example.com',
    validateBlur: employeeEmailError,
  },
];

export const newEmployeeFields = [
  {
    key: 'id',
    label: 'Employee ID (optional)',
    placeholder: 'e.g. EMP-0015',
    help: 'Leave blank to assign an ID automatically.',
    required: false,
    autoComplete: 'off',
  },
  ...employeeFields,
];

export function validateEmployee(form) {
  const values = { full_name: form.full_name.trim(), email: form.email.trim() };
  const errors = {};

  const nameError = values.full_name ? employeeNameInputError(values.full_name) : 'Full name is required.';
  if (nameError) errors.full_name = nameError;

  const emailError = employeeEmailError(values.email);
  if (emailError) errors.email = emailError;

  return { values, errors };
}


export function validateNewEmployee(form) {
  const { values, errors } = validateEmployee(form);
  const enteredId = form.id.trim();
  if (!enteredId) return { values, errors };

  const match = /^(?:EMP-)?([0-9]+)$/i.exec(enteredId);
  const id = match ? Number(match[1]) : 0;

  if (!Number.isInteger(id) || id < 1 || id > 4294967295) {
    errors.id = 'Enter a valid employee ID, such as 15 or EMP-0015.';
  } else {
    values.id = id;
  }

  return { values, errors };
}
