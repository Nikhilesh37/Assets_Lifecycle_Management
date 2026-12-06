import { History } from 'lucide-react';
import { AssetTimeline } from '@/components/asset-timeline';
import { PageHeading } from '@/components/page-heading';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { hrefFor } from '@/utils/navigation';

export function AssetHistoryPage({ assets, assetId, loading, error, onRetry }) {
  const selected = assets.find(({ id }) => String(id) === assetId);

  return (
    <>
      <PageHeading title="Asset History" description="Review assignments, status changes, and notes for any asset." />
      <div className="grid max-w-5xl gap-5">
        <section aria-label="Asset selection" className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
          <label htmlFor="history-asset" className="mb-2 block text-sm font-semibold">Asset</label>
          <Select
            value={selected ? assetId : ''}
            onValueChange={(id) => { window.location.hash = hrefFor('asset-history', id); }}
            disabled={loading || Boolean(error) || assets.length === 0}
          >
            <SelectTrigger id="history-asset" className="max-w-lg">
              <SelectValue data-slot="select-value" placeholder="Select an asset" />
            </SelectTrigger>
            <SelectContent className="max-w-[min(34rem,90vw)]">
              {assets.map(({ id, name, serial_number }) => (
                <SelectItem key={id} value={String(id)} className="break-words">
                  {name} ({serial_number})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </section>

        {loading && <p role="status" className="text-sm text-muted-foreground">Loading assets...</p>}
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4 text-sm">
            <p>{error.message}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>Try again</Button>
          </div>
        )}
        {!loading && !error && selected && <AssetTimeline key={selected.id} asset={selected} />}
        {!loading && !error && !selected && (
          <div className="grid justify-items-center gap-2 rounded-xl border bg-card px-5 py-10 text-center">
            <History className="size-5 text-primary" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {assetId ? 'Asset not found' : assets.length ? 'Choose an asset to view its timeline' : 'No assets yet'}
            </p>
            {!assets.length && (
              <Button asChild size="sm" variant="ghost"><a href={hrefFor('create-asset')}>Create asset</a></Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
