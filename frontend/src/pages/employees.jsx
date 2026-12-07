import { useState } from 'react';
import { Pencil, Plus, Search, Trash2, UsersRound } from 'lucide-react';
import { DeleteEmployeeDialog, EditEmployeeDialog } from '@/components/employee-dialogs';
import { ListPagination } from '@/components/list-pagination';
import { PageHeading } from '@/components/page-heading';
import { RowActionItem, RowActionsMenu } from '@/components/row-actions-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePagination } from '@/hooks/use-pagination';
import { formatEmployeeId } from '@/utils/employees';
import { hrefFor } from '@/utils/navigation';

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function EmployeesPage({
  employees, loading, error, assignedEmployeeIds, assignmentsReady, onRetry, onUpdated, onDeleted,
}) {
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const term = search.trim().toLowerCase();
  const visible = employees.filter(({ id, full_name, email }) =>
    [formatEmployeeId(id), full_name, email].some((value) => value.toLowerCase().includes(term)),
  );
  const pagination = usePagination(visible);
  const selectedEmployee = dialog && employees.find(({ id }) => id === dialog.employeeId);

  function closeDialog() {
    setDialog(null);
  }

  function restoreFocus(event) {
    event.preventDefault();
    const trigger = dialog?.trigger;
    const target = trigger?.isConnected ? trigger : document.getElementById('page-title');
    target?.focus();
  }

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
              aria-label="Search employees by ID, name, or email"
              placeholder="Search by ID, name, or email..."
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
          <Table aria-label="Employee list" className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Full name</TableHead>
                <TableHead>Email address</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.rows.map(({ id, full_name, email, created_at }) => (
                <TableRow key={id}>
                  <TableCell>
                    <span className="inline-block rounded-sm bg-muted px-2 py-1 font-mono text-xs font-medium whitespace-nowrap">
                      {formatEmployeeId(id)}
                    </span>
                  </TableCell>
                  <TableCell className="font-semibold break-words">{full_name}</TableCell>
                  <TableCell className="break-all text-muted-foreground">{email}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {created_at && <time dateTime={created_at}>{formatDate.format(new Date(created_at))}</time>}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionsMenu
                      label={`Actions for ${full_name} (${formatEmployeeId(id)})`}
                      onSelect={(action, trigger) => setDialog({ action, employeeId: id, trigger })}
                    >
                      {(select) => (
                        <>
                          <RowActionItem onSelect={() => select('edit')}>
                            <Pencil aria-hidden="true" />
                            Edit
                          </RowActionItem>
                          <RowActionItem
                            destructive
                            disabled={!assignmentsReady || assignedEmployeeIds.has(id)}
                            onSelect={() => select('delete')}
                          >
                            <Trash2 aria-hidden="true" />
                            Delete
                          </RowActionItem>
                          {assignedEmployeeIds.has(id) && (
                            <p className="px-2.5 pb-1.5 text-xs text-muted-foreground">Has assigned assets</p>
                          )}
                        </>
                      )}
                    </RowActionsMenu>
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

      {selectedEmployee && dialog.action === 'edit' && (
        <EditEmployeeDialog
          employee={selectedEmployee}
          onSaved={onUpdated}
          onClose={closeDialog}
          onCloseAutoFocus={restoreFocus}
        />
      )}

      {selectedEmployee && dialog.action === 'delete' && (
        <DeleteEmployeeDialog
          employee={selectedEmployee}
          hasAssignments={!assignmentsReady || assignedEmployeeIds.has(selectedEmployee.id)}
          onDeleted={onDeleted}
          onClose={closeDialog}
          onCloseAutoFocus={restoreFocus}
        />
      )}
    </>
  );
}
