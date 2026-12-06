import { Toaster as Sonner } from 'sonner';

export function Toaster({ theme }) {
  return (
    <Sonner
      position="bottom-right"
      theme={theme}
      closeButton
      style={{
        '--normal-bg': 'var(--card)',
        '--normal-text': 'var(--foreground)',
        '--normal-border': 'var(--border)',
      }}
      toastOptions={{ className: 'font-sans' }}
    />
  );
}
