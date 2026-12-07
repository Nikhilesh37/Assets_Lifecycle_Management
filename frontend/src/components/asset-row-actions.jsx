import { Archive, CircleCheck, History, Pencil, Trash2, Undo2, UserRoundCheck, Wrench } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { RowActionItem, RowActionsMenu } from '@/components/row-actions-menu';
import { canApplyAction, lifecycleActions } from '@/utils/lifecycle';

const actionIcons = {
  assign: UserRoundCheck,
  return: Undo2,
  repair: Wrench,
  'complete-repair': CircleCheck,
  retire: Archive,
};

export function AssetRowActions({ asset, onSelect }) {
  return (
    <RowActionsMenu
      label={`Actions for ${asset.name} (${asset.serial_number})`}
      onSelect={(action, trigger) => onSelect(asset.id, action, trigger)}
    >
      {(select) => (
        <>
          {Object.entries(lifecycleActions).map(([action, { label }]) => {
            const Icon = actionIcons[action];

            return (
              <RowActionItem
                key={action}
                disabled={!canApplyAction(asset.status, action)}
                onSelect={() => select(action)}
                destructive={action === 'retire'}
              >
                <Icon aria-hidden="true" />
                {label}
              </RowActionItem>
            );
          })}

          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <RowActionItem onSelect={() => select('edit')}>
            <Pencil aria-hidden="true" />
            Edit asset
          </RowActionItem>
          <RowActionItem onSelect={() => select('history')}>
            <History aria-hidden="true" />
            View history
          </RowActionItem>
          <RowActionItem destructive disabled={asset.can_delete !== true} onSelect={() => select('delete')}>
            <Trash2 aria-hidden="true" />
            Delete asset
          </RowActionItem>
          {asset.status === 'AVAILABLE' && asset.can_delete === false && (
            <p className="px-2.5 pb-1.5 text-xs text-muted-foreground">Requires creation-only history</p>
          )}
        </>
      )}
    </RowActionsMenu>
  );
}
