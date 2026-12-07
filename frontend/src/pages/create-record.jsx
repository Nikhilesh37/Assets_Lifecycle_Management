import { useEffect, useState } from 'react';
import { Box, UsersRound } from 'lucide-react';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { CreateRecordForm } from '@/components/create-record-form';
import { PageHeading } from '@/components/page-heading';
import { api } from '@/services/api';
import { assetFields, prepareAsset } from '@/utils/assets';
import { hrefFor } from '@/utils/navigation';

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

const employeeFields = [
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

function validateEmployee(form) {
  const values = { full_name: form.full_name.trim(), email: form.email.trim() };
  const errors = {};

  const nameError = values.full_name ? employeeNameInputError(values.full_name) : 'Full name is required.';
  if (nameError) errors.full_name = nameError;

  const emailError = employeeEmailError(values.email);
  if (emailError) errors.email = emailError;

  return { values, errors };
}

function FormAside({ title, icon: Icon, children }) {
  return (
    <aside className="rounded-xl border bg-muted/65 p-5 sm:p-6">
      <span className="mb-3 grid size-9 place-items-center rounded-md bg-accent text-accent-foreground">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <h2 className="font-display text-xl tracking-tight">{title}</h2>
      <div className="mt-2 grid gap-3 text-sm text-muted-foreground">{children}</div>
    </aside>
  );
}

export function CreateAssetPage({ onCreated }) {
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    api.listAssetCategories(controller.signal).then(
      (options) => { if (!controller.signal.aborted) setCategories(options); },
      (error) => { if (!controller.signal.aborted) setCategoryError(error); },
    );

    return () => controller.abort();
  }, [attempt]);

  function retryCategories() {
    setCategoryError(null);
    setAttempt((current) => current + 1);
  }

  const fields = assetFields.map((field) => field.key === 'category' ? { ...field, options: categories } : field);

  return (
    <>
      <PageHeading title="Create Asset" description="Register equipment before assigning it to an employee." />
      {!categories.length && (
        <div className="mb-4 text-sm text-muted-foreground">
          {categoryError ? (
            <p role="alert">
              Could not load asset categories.{' '}
              <button type="button" className="font-semibold underline" onClick={retryCategories}>Try again</button>
            </p>
          ) : <p role="status">Loading asset categories...</p>}
        </div>
      )}
      <div className="grid max-w-5xl items-start gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <CreateRecordForm
          title="Asset details"
          noun="Asset"
          fields={fields}
          disabled={categories.length === 0}
          validate={(form) => {
            const { asset, errors } = prepareAsset(form);
            return { values: asset, errors };
          }}
          save={api.createAsset}
          onCreated={onCreated}
          getName={(asset) => asset.name}
          conflictField="serial_number"
          listHref={hrefFor('asset-inventory')}
          listLabel="View inventory"
        />
        <FormAside title="Initial status" icon={Box}>
          <AssetStatusBadge status="AVAILABLE" />
          <p>Use the equipment?s unique serial number. The asset can be assigned from its inventory row after creation.</p>
        </FormAside>
      </div>
    </>
  );
}

export function CreateEmployeePage({ onCreated }) {
  return (
    <>
      <PageHeading title="Create Employee" description="Add someone to the directory so they can receive assets." />
      <div className="grid max-w-5xl items-start gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <CreateRecordForm
          title="Employee details"
          noun="Employee"
          fields={employeeFields}
          validate={validateEmployee}
          save={api.createEmployee}
          onCreated={onCreated}
          getName={(employee) => employee.full_name}
          conflictField="email"
          listHref={hrefFor('employees')}
          listLabel="View employee list"
        />
        <FormAside title="Asset assignments" icon={UsersRound}>
          <p>Each employee needs a unique email address. New employees appear in the Assign Asset dialog as soon as they are added.</p>
        </FormAside>
      </div>
    </>
  );
}
