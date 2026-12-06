import { Box, UsersRound } from 'lucide-react';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { CreateRecordForm } from '@/components/create-record-form';
import { PageHeading } from '@/components/page-heading';
import { api } from '@/services/api';
import { assetFields, prepareAsset } from '@/utils/assets';
import { hrefFor } from '@/utils/navigation';

const employeeFields = [
  { key: 'full_name', label: 'Full name', type: 'text', maxLength: 150, autoComplete: 'name', placeholder: 'e.g. Avery Morgan' },
  { key: 'email', label: 'Email address', type: 'email', maxLength: 254, autoComplete: 'email', placeholder: 'e.g. avery@example.com' },
];

function validateEmployee(form, nativeForm) {
  const values = { full_name: form.full_name.trim(), email: form.email.trim() };
  const errors = {};

  if (!values.full_name) errors.full_name = 'Full name is required.';
  if (!values.email) {
    errors.email = 'Email address is required.';
  } else if (nativeForm.elements.namedItem('email').validity.typeMismatch) {
    errors.email = 'Enter a valid email address.';
  }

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
  return (
    <>
      <PageHeading title="Create Asset" description="Register equipment before assigning it to an employee." />
      <div className="grid max-w-5xl items-start gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <CreateRecordForm
          title="Asset details"
          noun="Asset"
          fields={assetFields}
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
          <p>Use the equipment’s unique serial number. The asset can be assigned from its inventory row after creation.</p>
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
