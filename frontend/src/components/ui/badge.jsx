import { cn } from '@/utils/cn';

export function Badge({ className, ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn('inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold whitespace-nowrap', className)}
      {...props}
    />
  );
}
