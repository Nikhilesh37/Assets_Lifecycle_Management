import { useEffect, useState } from 'react';
import { ArrowRight, History, LoaderCircle, UserRound } from 'lucide-react';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';

const eventLabels = {
  CREATED: 'Asset created',
  ASSIGNED: 'Assigned',
  RETURNED: 'Returned',
  SENT_TO_REPAIR: 'Sent to repair',
  REPAIR_COMPLETED: 'Repair completed',
  RETIRED: 'Retired',
};

const timestampFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium',
});

function HistoryEntry({ event }) {
  const { event_type, employee_id, employee_name, from_status, to_status, notes, occurred_at } = event;
  const title = Object.hasOwn(eventLabels, event_type) ? eventLabels[event_type] : event_type.replaceAll('_', ' ');
  const date = new Date(occurred_at);
  const knownDate = occurred_at && Number.isFinite(date.getTime());

  return (
    <li className="relative pb-5 pl-6 last:pb-0">
      <span aria-hidden="true" className="absolute top-1.5 -left-1 size-2 rounded-full bg-primary ring-4 ring-card" />
      <div className="rounded-lg border bg-muted/35 px-4 py-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-semibold">{title}</p>
          {knownDate ? (
            <time dateTime={occurred_at} className="text-xs text-muted-foreground">
              {timestampFormat.format(date)}
            </time>
          ) : <span className="text-xs text-muted-foreground">Timestamp unavailable</span>}
        </div>

        {(from_status || to_status) && (
          <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Status transition">
            {from_status && <AssetStatusBadge status={from_status} />}
            {from_status && to_status && <ArrowRight className="size-3.5 text-muted-foreground" aria-label="to" />}
            {to_status && <AssetStatusBadge status={to_status} />}
          </div>
        )}

        {employee_id != null && (
          <p className="mt-2 flex items-start gap-1.5 text-sm break-words text-muted-foreground">
            <UserRound className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {employee_name || `Employee #${employee_id}`}
          </p>
        )}

        {notes && <p className="mt-2 text-sm break-words whitespace-pre-wrap">{notes}</p>}
      </div>
    </li>
  );
}

export function AssetTimeline({ asset }) {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    api.getAssetHistory(asset.id, controller.signal).then(
      (events) => { if (!controller.signal.aborted) setHistory(events); },
      (requestError) => { if (!controller.signal.aborted) setError(requestError); },
    );

    return () => controller.abort();
  }, [asset.id, attempt]);

  function retry() {
    setError(null);
    setAttempt((current) => current + 1);
  }

  return (
    <section aria-labelledby="timeline-title" className="rounded-xl border bg-card p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div>
          <h2 id="timeline-title" className="flex items-center gap-2 font-display text-2xl tracking-tight">
            <History className="size-5 text-primary" aria-hidden="true" />
            Activity timeline
          </h2>
          <p className="mt-1 text-sm break-words text-muted-foreground">{asset.name} ({asset.serial_number})</p>
        </div>
        <AssetStatusBadge status={asset.status} />
      </div>

      {error && (
        <div role="alert" className="grid justify-items-start gap-3 rounded-lg border p-4 text-sm">
          <p className="text-destructive">{error.message}</p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>Try again</Button>
        </div>
      )}
      {!error && history === null && (
        <p role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          Loading history...
        </p>
      )}
      {history?.length === 0 && <p className="py-4 text-sm text-muted-foreground">No history has been recorded for this asset.</p>}
      {history?.length > 0 && (
        <ol aria-label="Audit timeline, oldest first" className="ml-1 border-l">
          {history.map((event) => <HistoryEntry key={event.id} event={event} />)}
        </ol>
      )}
    </section>
  );
}
