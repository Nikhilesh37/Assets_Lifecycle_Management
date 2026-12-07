import { useState } from 'react';
import { AssetRecordForm } from '@/components/asset-record-form';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/services/api';

export function EditAssetDialog({ asset, onSaved, onClose, onCloseAutoFocus }) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Edit asset</DialogTitle>
          <DialogDescription className="break-words">{asset.name} ({asset.serial_number})</DialogDescription>
        </DialogHeader>

        <AssetRecordForm
          initialValues={asset}
          save={(values) => api.updateAsset(asset.id, values)}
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
