import { useRef, useState } from 'react';
import { Archive, CircleCheck, Copy, Ellipsis, History, Undo2, UserRoundCheck, Wrench } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import { canApplyAction, lifecycleActions } from '@/utils/lifecycle';

const actionIcons = {
  assign: UserRoundCheck,
  return: Undo2,
  repair: Wrench,
  'complete-repair': CircleCheck,
  retire: Archive,
};
const itemClass = 'flex items-center gap-2 rounded-sm px-2.5 py-2 text-sm font-medium outline-none data-disabled:cursor-default data-disabled:opacity-40 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4';

export function AssetRowActions({ asset, onSelect, onDuplicate }) {
  const [duplicating, setDuplicating] = useState(false);
  const triggerRef = useRef(null);
  const openingDialog = useRef(false);

  function select(action) {
    openingDialog.current = true;
    onSelect(asset.id, action, triggerRef.current);
  }

  async function duplicate() {
    if (duplicating) return;
    setDuplicating(true);

    try {
      await onDuplicate(asset.id);
    } finally {
      setDuplicating(false);
    }
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Actions for ${asset.name} (${asset.serial_number})`}
          className="size-8 px-0"
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-30 min-w-44 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
          onCloseAutoFocus={(event) => {
            if (openingDialog.current) {
              event.preventDefault();
              openingDialog.current = false;
            }
          }}
        >
          {Object.entries(lifecycleActions).map(([action, { label }]) => {
            const Icon = actionIcons[action];

            return (
              <DropdownMenu.Item
                key={action}
                disabled={!canApplyAction(asset.status, action)}
                onSelect={() => select(action)}
                className={cn(itemClass, action === 'retire' && 'text-destructive')}
              >
                <Icon aria-hidden="true" />
                {label}
              </DropdownMenu.Item>
            );
          })}

          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item disabled={duplicating} onSelect={duplicate} className={itemClass}>
            <Copy aria-hidden="true" />
            {duplicating ? 'Duplicating...' : 'Duplicate asset'}
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => select('history')} className={itemClass}>
            <History aria-hidden="true" />
            View history
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
