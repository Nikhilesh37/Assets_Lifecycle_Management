import { LoaderCircle, PackageOpen, Search, TriangleAlert } from 'lucide-react';
import { AssetRowActions } from '@/components/asset-row-actions';
import { AssetStatusBadge } from '@/components/asset-status-badge';
import { ListPagination } from '@/components/list-pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePagination } from '@/hooks/use-pagination';
import { assetStatuses } from '@/utils/assets';
import { cn } from '@/utils/cn';

const categoryPrefix = 'category:';

function AssetFilters({ filters, categories, onChange, onClear }) {
  const { search, status, category } = filters;
  const isFiltered = Boolean(search.trim() || status || category);

  return (
    <div className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-6">
      <div className="relative w-full sm:mr-auto sm:max-w-80">
        <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
        <Input
          aria-label="Search by serial number, name, category, or assigned employee"
          placeholder="Search assets..."
          type="search"
          value={search}
          onChange={(event) => onChange('search', event.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex">
        <Select value={status || 'all'} onValueChange={(value) => onChange('status', value === 'all' ? '' : value)}>
          <SelectTrigger aria-label="Filter by status" className="min-w-0 sm:w-36">
            <SelectValue data-slot="select-value" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(assetStatuses).map(([value, { label }]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={category ? categoryPrefix + category : 'all'}
          onValueChange={(value) => onChange('category', value === 'all' ? '' : value.slice(categoryPrefix.length))}
        >
          <SelectTrigger aria-label="Filter by category" className="min-w-0 sm:w-40">
            <SelectValue data-slot="select-value" />
          </SelectTrigger>
          <SelectContent className="max-w-[min(20rem,90vw)]">
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((name) => (
              <SelectItem className="break-all" key={name} value={categoryPrefix + name}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isFiltered && (
        <Button variant="ghost" type="button" className="self-start sm:self-auto" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

function Assignee({ id, employeeNames }) {
  if (id == null) {
    return <span className="text-sm text-muted-foreground">Unassigned</span>;
  }

  const name = employeeNames.get(id);

  if (!name) {
    return <span className="text-sm text-muted-foreground">Employee #{id}</span>;
  }

  const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase();

  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
        {initials}
      </span>
      <span className="break-words">{name}</span>
    </span>
  );
}

function TableMessage({ icon: Icon, title, description, action, isLoading }) {
  return (
    <div role={isLoading ? 'status' : undefined} className="flex min-h-48 flex-col items-center justify-center px-6 py-8 text-center">
      <span className="mb-3 grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon className={cn('size-5', isLoading && 'motion-safe:animate-spin')} aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

function InventoryMessage({ total, loading, error, onRetry }) {
  if (loading) {
    return <TableMessage icon={LoaderCircle} title="Loading assets..." isLoading />;
  }

  if (error) {
    return (
      <TableMessage
        icon={TriangleAlert}
        title="Could not load assets"
        description={error.message}
        action={<Button type="button" size="sm" variant="outline" onClick={onRetry}>Try again</Button>}
      />
    );
  }

  return (
    <TableMessage
      icon={total ? Search : PackageOpen}
      title={total ? 'No matching assets' : 'No assets yet'}
      description={total ? 'Try a different search or filter.' : 'Create an asset to add your first inventory record.'}
    />
  );
}

function AssetRows({ assets, employeeNames, onAssetAction, onDuplicate }) {
  return (
    <TableBody>
      {assets.map((asset) => (
        <TableRow key={asset.id} className="hover:bg-muted/60">
          <TableCell className="max-w-48 pl-6">
            <span className="inline-block max-w-full rounded-sm bg-muted px-2 py-1 font-mono text-xs font-medium break-all">
              {asset.serial_number}
            </span>
          </TableCell>
          <TableCell className="max-w-64 font-semibold break-words">{asset.name}</TableCell>
          <TableCell className="max-w-48 break-words text-muted-foreground">{asset.category}</TableCell>
          <TableCell><AssetStatusBadge status={asset.status} /></TableCell>
          <TableCell className="max-w-52">
            <Assignee id={asset.assigned_employee_id} employeeNames={employeeNames} />
          </TableCell>
          <TableCell className="pr-6 text-right">
            <AssetRowActions asset={asset} onSelect={onAssetAction} onDuplicate={onDuplicate} />
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  );
}

export function AssetTable({
  assets, total, loading, error, employeeError, employeeNames, filters, categories, onFilter, onClear, onRetry, onRetryEmployees, onAssetAction, onDuplicate,
}) {
  const pagination = usePagination(assets);
  const hasRows = !loading && !error && pagination.rows.length > 0;
  const columns = ['Serial number', 'Asset name', 'Category', 'Status', 'Assigned employee', 'Actions'];

  return (
    <section
      id="asset-inventory"
      aria-labelledby="page-title"
      className="scroll-mt-6 overflow-hidden rounded-xl border bg-card shadow-xs"
    >
      <AssetFilters
        filters={filters}
        categories={categories}
        onChange={(key, value) => {
          pagination.setPage(1);
          onFilter(key, value);
        }}
        onClear={() => {
          pagination.setPage(1);
          onClear();
        }}
      />

      {employeeError && !error && (
        <div role="alert" className="mx-5 mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-muted px-3 py-2 text-sm text-destructive sm:mx-6">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          Assignee names could not be loaded.
          <button type="button" onClick={onRetryEmployees} className="font-semibold underline underline-offset-4">Try again</button>
        </div>
      )}

      <div className="border-y">
        <Table aria-label="Asset inventory" className="min-w-[780px]">
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead key={column} className={cn(index === 0 && 'pl-6', column === 'Actions' && 'w-16 pr-6 text-right')}>{column}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          {hasRows && (
            <AssetRows
              assets={pagination.rows}
              employeeNames={employeeNames}
              onAssetAction={onAssetAction}
              onDuplicate={onDuplicate}
            />
          )}
        </Table>

        {!hasRows && <InventoryMessage total={total} loading={loading} error={error} onRetry={onRetry} />}
      </div>

      {!loading && !error && (
        <ListPagination pagination={pagination} count={assets.length} total={total} singular="asset" plural="assets" />
      )}
    </section>
  );
}
