import { useState } from 'react';
import {
  Boxes, ChevronRight, ClipboardList, History, LayoutDashboard, Menu, Moon, PackagePlus, Sun, UserRoundPlus, UsersRound, X,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { hrefFor, pageTitles } from '@/utils/navigation';

const groups = [
  { links: [['dashboard', LayoutDashboard]] },
  {
    label: 'Assets',
    links: [['asset-inventory', ClipboardList], ['create-asset', PackagePlus], ['asset-history', History]],
  },
  {
    label: 'People',
    links: [['employees', UsersRound], ['create-employee', UserRoundPlus]],
  },
];

function ThemeToggle({ theme, onThemeChange, compact = false }) {
  const dark = theme === 'dark';
  const Icon = dark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={() => onThemeChange(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'flex items-center gap-2.5 rounded-lg border border-sidebar-line text-sm font-medium text-sidebar-ink outline-none transition-colors hover:bg-sidebar-active focus-visible:ring-2 focus-visible:ring-sidebar-mark',
        compact ? 'justify-center p-2' : 'w-full px-3 py-2.5',
      )}
    >
      <Icon className="size-4 shrink-0 text-sidebar-mark" aria-hidden="true" />
      {!compact && (dark ? 'Light mode' : 'Dark mode')}
    </button>
  );
}

export function DashboardShell({ page, theme, onThemeChange, children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_minmax(0,1fr)] 2xl:grid-cols-[252px_minmax(0,1fr)]">
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="sr-only fixed top-3 left-3 z-60 rounded-md bg-card px-3 py-2 focus:not-sr-only"
      >
        Skip to content
      </a>

      <aside className="bg-sidebar text-sidebar-ink lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto">
        <div className="flex min-h-18 items-center justify-between gap-2 border-b border-sidebar-line px-4 sm:px-6 lg:min-h-22 lg:px-5">
          <a
            href={hrefFor('dashboard')}
            onClick={() => setMenuOpen(false)}
            className="flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-mark"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sidebar-mark text-sidebar">
              <Boxes className="size-5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="text-[1.02rem] font-bold tracking-tight">Asset Lifecycle</span>
          </a>

          <div className="flex items-center gap-1.5 lg:hidden">
            <ThemeToggle theme={theme} onThemeChange={onThemeChange} compact />
            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menuOpen}
              aria-controls="workspace-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg border border-sidebar-line p-2 text-sidebar-ink outline-none focus-visible:ring-2 focus-visible:ring-sidebar-mark"
            >
              {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <nav
          id="workspace-navigation"
          aria-label="Workspace"
          className={cn('space-y-6 px-3 py-5 sm:px-5 lg:block lg:flex-1 lg:py-6', !menuOpen && 'hidden')}
        >
          {groups.map(({ label, links }) => (
            <div key={label ?? 'dashboard'}>
              {label && <p className="mb-2 px-3 text-xs font-semibold tracking-[0.12em] text-sidebar-muted uppercase">{label}</p>}
              <ul className="grid gap-1">
                {links.map(([id, Icon]) => (
                  <li key={id}>
                    <a
                      href={hrefFor(id)}
                      aria-current={page === id ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        'flex min-h-10 items-center gap-3 rounded-md border-l-2 border-transparent px-3 text-sm font-medium text-sidebar-muted outline-none transition-colors hover:bg-sidebar-active hover:text-sidebar-ink focus-visible:ring-2 focus-visible:ring-sidebar-mark',
                        page === id && 'border-sidebar-mark bg-sidebar-active font-semibold text-sidebar-ink',
                      )}
                    >
                      <Icon className={cn('size-[17px] shrink-0', page === id && 'text-sidebar-mark')} aria-hidden="true" />
                      {pageTitles[id]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="hidden border-t border-sidebar-line p-5 lg:block">
          <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 outline-none">
        <div className="border-b bg-card/60">
          <div className="mx-auto flex min-h-14 max-w-[1500px] items-center gap-2 px-4 text-sm sm:px-7 lg:px-9 xl:px-12">
            <span className="text-muted-foreground">Workspace</span>
            <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span className="font-semibold">{pageTitles[page]}</span>
          </div>
        </div>

        <div className="mx-auto max-w-[1500px] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 lg:px-9 xl:px-12">
          {children}
        </div>
      </main>
    </div>
  );
}
