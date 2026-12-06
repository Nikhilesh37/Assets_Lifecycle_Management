import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/services/api';
import { canApplyAction, lifecycleActions } from '@/utils/lifecycle';

const notesLimit = 2000;

export function AssetActionDialog({
  action, asset, employees, employeeLoading, employeeError, onRetryEmployees,
  onUpdated, onConflict, onClose, onCloseAutoFocus,
}) {
  const [selection, setSelection] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const warningRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const { title, label, success, failure } = lifecycleActions[action];
  const assigning = action === 'assign';
  const returning = action === 'return';
  const canApply = canApplyAction(asset.status, action);
  const requiresSelection = assigning || returning;
  const validSelection = assigning
    ? employees.some(({ id }) => String(id) === selection)
    : !returning || selection === 'GOOD' || selection === 'DAMAGED';

  useEffect(() => {
    if (warning) warningRef.current?.focus();
  }, [warning]);

  function changeSelection(value) {
    setSelection(value);
    setWarning('');
    setError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!warning) void submit();
  }

  async function submit(confirmSameCategory = false) {
    if (saving || !canApply || !validSelection) return;

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > notesLimit) {
      setError(`Notes must be ${notesLimit} characters or fewer.`);
      return;
    }

    const body = trimmedNotes ? { notes: trimmedNotes } : {};
    if (assigning) {
      body.employee_id = Number(selection);
      if (confirmSameCategory) body.confirm_same_category = true;
    }
    if (returning) body.condition = selection;

    setSaving(true);
    setError('');

    try {
      const updatedAsset = await api.applyAssetAction(asset.id, action, body);
      onUpdated(updatedAsset);
      toast.success(success, { description: updatedAsset.name });
      onClose();
    } catch (requestError) {
      if (assigning && requestError.code === 'SAME_CATEGORY_ASSIGNMENT') {
        setWarning(requestError.message);
        return;
      }

      setWarning('');
      setError(requestError.message);
      toast.error(failure ?? `Could not ${action} asset`, { description: requestError.message });

      if (requestError.status === 409) {
        await onConflict(asset.id);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="break-words">{asset.name} ({asset.serial_number})</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2.5 text-sm">
            <span className="font-medium text-muted-foreground">Current status</span>
            <AssetStatusBadge status={asset.status} />
          </div>

          {requiresSelection && (
            <div className="grid gap-1.5">
              <label id="action-selection-label" htmlFor="action-selection" className="text-sm font-semibold">
                {assigning ? 'Employee' : 'Return condition'}
              </label>
              <Select
                value={selection}
                onValueChange={changeSelection}
                disabled={saving || (assigning && (employeeLoading || employees.length === 0))}
              >
                <SelectTrigger id="action-selection" aria-labelledby="action-selection-label">
                  <SelectValue data-slot="select-value" placeholder={assigning ? 'Select an employee' : 'Select the condition'} />
                </SelectTrigger>
                <SelectContent className="max-w-[min(24rem,90vw)]">
                  {assigning ? employees.map(({ id, full_name, email }) => (
                    <SelectItem key={id} value={String(id)} className="break-words">
                      {full_name} ({email})
                    </SelectItem>
                  )) : (
                    <>
                      <SelectItem value="GOOD">Good condition - Available</SelectItem>
                      <SelectItem value="DAMAGED">Damaged - In Repair</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>

              {assigning && employeeError && (
                <p className="text-sm text-destructive">
                  Could not load employees.{' '}
                  <button type="button" className="font-semibold underline" onClick={onRetryEmployees}>Try again</button>
                </p>
              )}
              {assigning && employeeLoading && <p role="status" className="text-sm text-muted-foreground">Loading employees...</p>}
              {assigning && !employeeLoading && !employeeError && employees.length === 0 && (
                <p className="text-sm text-muted-foreground">Create an employee from the sidebar before assigning this asset.</p>
              )}
            </div>
          )}

          {action === 'repair' && (
            <p className="text-sm text-muted-foreground">
              The asset moves to In Repair.{asset.assigned_employee_id != null && ' Its current assignment will end.'}
            </p>
          )}
          {action === 'complete-repair' && (
            <p className="text-sm text-muted-foreground">The asset will become Available for a new assignment.</p>
          )}
          {action === 'retire' && (
            <p className="text-sm text-muted-foreground">Retirement is permanent and ends any current assignment.</p>
          )}

          <div className="grid gap-1.5">
            <label htmlFor="action-notes" className="text-sm font-semibold">
              Notes <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="action-notes"
              rows={3}
              maxLength={notesLimit}
              value={notes}
              disabled={saving}
              onChange={(event) => setNotes(event.target.value)}
              className="w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
            />
          </div>

          {warning && (
            <div
              ref={warningRef}
              role="alert"
              tabIndex={-1}
              className="flex items-start gap-2.5 rounded-lg border border-primary/35 bg-accent px-3 py-2.5 text-sm text-accent-foreground outline-none"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="break-words">{warning} Would you like to assign this one as well?</p>
            </div>
          )}

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!canApply && !error && <p role="alert" className="text-sm text-destructive">This action is unavailable for the current status.</p>}

          <DialogFooter className="border-t pt-4">
            <DialogClose asChild>
              <Button variant="outline" type="button" disabled={saving}>Cancel</Button>
            </DialogClose>
            <Button
              key={warning ? 'confirm-assignment' : 'submit-action'}
              type={warning ? 'button' : 'submit'}
              onClick={warning ? () => void submit(true) : undefined}
              disabled={saving || !canApply || !validSelection}
              className={action === 'retire' ? 'bg-destructive hover:bg-destructive/90' : undefined}
            >
              {saving && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
              {saving ? 'Saving...' : warning ? 'Assign anyway' : label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
