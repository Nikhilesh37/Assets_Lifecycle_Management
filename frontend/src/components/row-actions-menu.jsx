import { useRef } from 'react';
import { Ellipsis } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

const itemClass = 'flex items-center gap-2 rounded-sm px-2.5 py-2 text-sm font-medium outline-none data-disabled:cursor-default data-disabled:opacity-40 data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4';

export function RowActionItem({ className, destructive = false, ...props }) {
  return <DropdownMenu.Item className={cn(itemClass, destructive && 'text-destructive', className)} {...props} />;
}

export function RowActionsMenu({ label, onSelect, children }) {
  const triggerRef = useRef(null);
  const selectedAction = useRef(false);

  function select(action) {
    selectedAction.current = true;
    onSelect(action, triggerRef.current);
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="sm"
          aria-label={label}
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
            // Let the newly opened dialog or page manage focus after selecting an action.
            if (selectedAction.current) {
              event.preventDefault();
              selectedAction.current = false;
            }
          }}
        >
          {children(select)}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
