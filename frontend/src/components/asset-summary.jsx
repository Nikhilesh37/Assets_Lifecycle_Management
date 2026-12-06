import { Archive, Box, CircleCheck, UserRoundCheck, Wrench } from 'lucide-react';
import { assetStatuses } from '@/utils/assets';
import { cn } from '@/utils/cn';

const cards = [
  { key: 'total', label: 'Total assets', icon: Box },
  { key: 'AVAILABLE', icon: CircleCheck },
  { key: 'ASSIGNED', icon: UserRoundCheck },
  { key: 'IN_REPAIR', icon: Wrench },
  { key: 'RETIRED', icon: Archive },
];

const formatCount = new Intl.NumberFormat();

export function AssetSummary({ counts }) {
  return (
    <section aria-label="Asset summary">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
        {cards.map(({ key, label, icon: Icon }) => {
          const isTotal = key === 'total';

          return (
            <div
              key={key}
              className={cn(
                'grid min-h-36 content-between gap-4 rounded-xl border bg-card p-4 shadow-xs sm:p-5',
                isTotal && 'summary-primary col-span-2 border-primary bg-primary text-primary-foreground md:col-span-1',
              )}
            >
              <dt className="grid gap-3">
                <span className={cn('grid size-9 place-items-center rounded-md', isTotal ? 'bg-primary-foreground/15' : assetStatuses[key].badge)}>
                  <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
                </span>
                <span className={cn('text-sm font-semibold', !isTotal && 'text-muted-foreground')}>
                  {label ?? assetStatuses[key].label}
                </span>
              </dt>
              <dd className="-mt-2 text-3xl leading-none font-bold tracking-tight tabular-nums">
                {counts ? formatCount.format(counts[key]) : <span aria-label="Unavailable">&mdash;</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
