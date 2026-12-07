import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { RecordForm } from '@/components/record-form';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/services/api';
import { employeeFields, validateEmployee } from '@/utils/employees';

export function EditEmployeeDialog({ employee, onSaved, onClose, onCloseAutoFocus }) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Edit employee</DialogTitle>
          <DialogDescription>Update the name or email for {employee.full_name}.</DialogDescription>
        </DialogHeader>

        <RecordForm
          noun="Employee"
          fields={employeeFields}
          initialValues={employee}
          validate={validateEmployee}
          save={(values) => api.updateEmployee(employee.id, values)}
          getName={(record) => record.full_name}
          conflictField="email"
          onSaved={(record) => {
            onSaved(record);
            onClose();
          }}
          onCancel={onClose}
          onSavingChange={setSaving}
        />
      </DialogContent>
    </Dialog>
  );
}

export function DeleteEmployeeDialog({ employee, hasAssignments, onDeleted, onClose, onCloseAutoFocus }) {
  const [deleting, setDeleting] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const canDelete = !hasAssignments && requestError?.status !== 409;

  async function confirmDelete() {
    if (deleting || !canDelete) return;
    setDeleting(true);
    setRequestError(null);

    try {
      await api.deleteEmployee(employee.id);
      onDeleted(employee.id);
      toast.success('Employee removed', { description: employee.full_name });
      onClose();
    } catch (error) {
      setRequestError(error);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !deleting) onClose(); }}>
      <DialogContent showCloseButton={!deleting} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Delete employee?</DialogTitle>
          <DialogDescription className="break-words">{employee.full_name} ({employee.email})</DialogDescription>
        </DialogHeader>

        <p className="mt-4 text-sm text-muted-foreground">
          This removes the employee from the directory and retains their past asset history.
        </p>
        {(requestError || hasAssignments) && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {requestError?.message || 'Return this employee’s assigned assets before deleting them.'}
          </p>
        )}

        <DialogFooter className="mt-5 border-t pt-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={deleting}>Cancel</Button>
          </DialogClose>
          <Button
            type="button"
            className="bg-destructive hover:bg-destructive/90"
            disabled={deleting || !canDelete}
            onClick={confirmDelete}
          >
            {deleting && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
            {deleting ? 'Deleting...' : 'Delete employee'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
