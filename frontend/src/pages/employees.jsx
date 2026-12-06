import { useState } from 'react';
import { Plus, Search, UsersRound } from 'lucide-react';
import { ListPagination } from '@/components/list-pagination';
import { PageHeading } from '@/components/page-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePagination } from '@/hooks/use-pagination';
import { hrefFor } from '@/utils/navigation';

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function EmployeesPage({ employees, loading, error, onRetry }) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = employees.filter(({ full_name, email }) =>
    full_name.toLowerCase().includes(term) || email.toLowerCase().includes(term),
  );
  const pagination = usePagination(visible);

  function updateSearch(value) {
    setSearch(value);
    pagination.setPage(1);
  }

  return (
    <>
      <PageHeading
        title="Employee List"
        description="Find people in the asset assignment directory."
        action={<Button asChild><a href={hrefFor('create-employee')}><Plus aria-hidden="true" /> Create employee</a></Button>}
      />

      <section aria-labelledby="page-title" className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="border-b p-4 sm:px-6">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Search employees by name or email"
              placeholder="Search employees..."
              className="pl-9"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
            />
          </div>
        </div>

        {loading && <p role="status" className="p-6 text-sm text-muted-foreground">Loading employees...</p>}
        {error && (
          <div role="alert" className="grid justify-items-start gap-2 p-6 text-sm">
            <p>{error.message}</p>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>Try again</Button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="grid justify-items-center gap-2 px-6 py-10 text-center text-sm">
            <UsersRound className="size-5 text-primary" aria-hidden="true" />
            <p className="font-semibold">{term ? 'No matching employees' : 'No employees yet'}</p>
            {term && <Button type="button" size="sm" variant="ghost" onClick={() => updateSearch('')}>Clear search</Button>}
          </div>
        )}

        {visible.length > 0 && (
          <Table aria-label="Employee list" className="min-w-[480px]">
            <TableHeader>
              <TableRow>
                <TableHead>Full name</TableHead>
                <TableHead>Email address</TableHead>
                <TableHead>Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map(({ id, full_name, email, created_at }) => (
                <TableRow key={id}>
                  <TableCell className="font-semibold break-words">{full_name}</TableCell>
                  <TableCell className="break-all text-muted-foreground">{email}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {created_at && <time dateTime={created_at}>{formatDate.format(new Date(created_at))}</time>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {!loading && !error && (
          <ListPagination
            pagination={pagination}
            count={visible.length}
            total={employees.length}
            singular="employee"
            plural="employees"
            className="border-t"
          />
        )}
      </section>
    </>
  );
}
