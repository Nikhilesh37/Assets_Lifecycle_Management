import { useEffect, useState } from 'react';
import { Box, UsersRound } from 'lucide-react';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { RecordForm } from '@/components/record-form';
import { PageHeading } from '@/components/page-heading';
import { api } from '@/services/api';
import { assetFields, prepareAsset } from '@/utils/assets';
import { newEmployeeFields, validateNewEmployee } from '@/utils/employees';
import { hrefFor } from '@/utils/navigation';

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
        <RecordForm
          title="Asset details"
          noun="Asset"
          fields={fields}
          disabled={categories.length === 0}
          validate={(form) => {
            const { asset, errors } = prepareAsset(form);
            return { values: asset, errors };
          }}
          save={api.createAsset}
          onSaved={onCreated}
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
        <RecordForm
          title="Employee details"
          noun="Employee"
          fields={newEmployeeFields}
          validate={validateNewEmployee}
          save={api.createEmployee}
          onSaved={onCreated}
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
