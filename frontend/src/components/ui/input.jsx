import { cn } from '@/utils/cn';

export function Input({ className, type = 'text', ...props }) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn('h-10 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/20', className)}
      {...props}
    />
  );
}
