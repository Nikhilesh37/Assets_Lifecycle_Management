import { ArrowRight, Box, ChevronRight, Plus, TriangleAlert } from 'lucide-react';
import { AssetSummary } from '@/components/asset-summary';
import { PageHeading } from '@/components/page-heading';
import { Button } from '@/components/ui/button';
import { assetStatuses, summarizeAssets } from '@/utils/assets';
import { cn } from '@/utils/cn';
import { hrefFor } from '@/utils/navigation';

function StatusBreakdown({ counts }) {
  return (
    <section aria-labelledby="status-breakdown-title" className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <h2 id="status-breakdown-title" className="font-display text-2xl tracking-tight">Assets by status</h2>

      {counts ? (
        <ul className="mt-5 grid gap-4">
          {Object.entries(assetStatuses).map(([key, status]) => {
            const count = counts[key];
            const share = counts.total ? (count / counts.total) * 100 : 0;

            return (
              <li key={key} className="grid gap-1.5">
                <div className="flex justify-between gap-3 text-sm font-medium">
                  <span>{status.label}</span>
                  <span className="tabular-nums">{count}</span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className={cn('h-full rounded-full', status.dot)} style={{ width: `${share}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-4 text-sm text-muted-foreground">Status counts are unavailable.</p>}
    </section>
  );
}

function RecentAssets({ assets, loading, error }) {
  const recent = [...assets].sort((first, second) => second.id - first.id).slice(0, 4);

  return (
    <section aria-labelledby="recent-assets-title" className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-5 sm:px-6">
        <h2 id="recent-assets-title" className="font-display text-2xl tracking-tight">Recently added</h2>
        <Button asChild size="sm" variant="ghost">
          <a href={hrefFor('asset-inventory')}>View inventory <ArrowRight aria-hidden="true" /></a>
        </Button>
      </div>

      {loading && <p role="status" className="px-5 pb-6 text-sm text-muted-foreground sm:px-6">Loading assets...</p>}
      {!loading && error && <p className="px-5 pb-6 text-sm text-muted-foreground sm:px-6">Recent assets are unavailable.</p>}
      {!loading && !error && recent.length === 0 && (
        <div className="px-5 pb-6 text-sm text-muted-foreground sm:px-6">
          <p>No assets have been added yet.</p>
        </div>
      )}
      {!loading && !error && recent.length > 0 && (
        <ul className="divide-y border-t">
          {recent.map(({ id, name, serial_number }) => (
            <li key={id}>
              <a
                href={hrefFor('asset-history', id)}
                className="flex min-w-0 items-center gap-3 px-5 py-3 outline-none transition-colors hover:bg-muted focus-visible:bg-accent sm:px-6"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-primary">
                  <Box aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{name}</span>
                  <span className="block truncate font-mono text-xs text-muted-foreground">{serial_number}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Dashboard({ assets, loading, error, onRetry }) {
  const counts = loading || error ? null : summarizeAssets(assets);

  return (
    <>
      <PageHeading
        title="Dashboard"
        description="Track your inventory and see where assets are in their lifecycle."
        action={
          <Button asChild>
            <a href={hrefFor('create-asset')}><Plus aria-hidden="true" /> Create asset</a>
          </Button>
        }
      />

      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border bg-muted px-4 py-3 text-sm">
          <TriangleAlert className="size-4" aria-hidden="true" />
          <span>{error.message}</span>
          <button className="font-semibold underline" type="button" onClick={onRetry}>Try again</button>
        </div>
      )}

      <div className="grid gap-5 sm:gap-6">
        <AssetSummary counts={counts} />
        <div className="grid items-start gap-5 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <StatusBreakdown counts={counts} />
          <RecentAssets assets={assets} loading={loading} error={error} />
        </div>
      </div>
    </>
  );
}
