import { Box, UsersRound } from 'lucide-react';
import { AssetRecordForm } from '@/components/asset-record-form';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { RecordForm } from '@/components/record-form';
import { PageHeading } from '@/components/page-heading';
import { api } from '@/services/api';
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
  return (
    <>
      <PageHeading title="Create Asset" description="Register equipment before assigning it to an employee." />
      <div className="grid max-w-5xl items-start gap-5 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <AssetRecordForm
          title="Asset details"
          save={api.createAsset}
          onSaved={onCreated}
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
