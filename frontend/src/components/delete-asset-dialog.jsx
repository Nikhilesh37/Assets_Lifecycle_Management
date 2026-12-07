import { useState } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/services/api';

export function DeleteAssetDialog({ asset, onDeleted, onConflict, onClose, onCloseAutoFocus }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const canDelete = asset.can_delete === true;

  async function deleteAsset() {
    if (deleting || !canDelete) return;

    setDeleting(true);
    setError('');

    try {
      await api.deleteAsset(asset.id);
      onDeleted(asset.id);
      toast.success('Asset deleted', { description: asset.serial_number });
      onClose();
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.status === 409 || requestError.status === 404) {
        await onConflict(asset.id);
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !deleting) onClose(); }}>
      <DialogContent showCloseButton={!deleting} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Delete asset permanently?</DialogTitle>
          <DialogDescription className="break-words">{asset.name} ({asset.serial_number})</DialogDescription>
        </DialogHeader>

        <p className="mt-4 text-sm text-muted-foreground">
          This permanently removes the asset and its history.
        </p>

        {(error || !canDelete) && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error || 'Only available assets with creation-only history can be deleted.'}
          </p>
        )}

        <DialogFooter className="mt-5 border-t pt-4">
          <DialogClose asChild>
            <Button variant="outline" type="button" disabled={deleting}>Cancel</Button>
          </DialogClose>
          <Button
            type="button"
            className="bg-destructive hover:bg-destructive/90"
            disabled={deleting || !canDelete}
            onClick={deleteAsset}
          >
            {deleting ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
            {deleting ? 'Deleting...' : 'Delete permanently'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
