import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

export function ListPagination({ pagination, count, total, singular, plural, className }) {
  const { page, pageCount, start, end, setPage } = pagination;
  const label = count === 1 ? singular : plural;
  const matching = count < total ? ' matching' : '';
  const summary = count ? `Showing ${start}–${end} of ${count}${matching} ${label}` : `0${matching} ${label}`;

  return (
    <footer className={cn('flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-muted-foreground sm:px-6', className)}>
      <p aria-live="polite" className="font-medium tabular-nums">
        {summary}{matching && ` · ${total} total`}
      </p>

      {pageCount > 1 && (
        <nav aria-label={`${plural} pagination`} className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <span className="whitespace-nowrap tabular-nums">Page {page} of {pageCount}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next page"
            disabled={page === pageCount}
            onClick={() => setPage(page + 1)}
          >
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </nav>
      )}
    </footer>
  );
}
