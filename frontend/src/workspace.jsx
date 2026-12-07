import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { AssetActionDialog } from '@/components/asset-action-dialog';
import { AssetTable } from '@/components/asset-table';
import { DashboardShell } from '@/components/dashboard-shell';
import { DeleteAssetDialog } from '@/components/delete-asset-dialog';
import { EditAssetDialog } from '@/components/edit-asset-dialog';
import { PageHeading } from '@/components/page-heading';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { AssetHistoryPage } from '@/pages/asset-history';
import { CreateAssetPage, CreateEmployeePage } from '@/pages/create-record';
import { Dashboard } from '@/pages/dashboard';
import { EmployeesPage } from '@/pages/employees';
import { api } from '@/services/api';
import { filterAssets, getCategories } from '@/utils/assets';
import { hrefFor, pageTitles, readRoute } from '@/utils/navigation';

const emptyFilters = { search: '', status: '', category: '' };
const initialLoad = { records: [], error: null, loading: true };

function initialTheme() {
  try {
    const saved = window.localStorage.getItem('asset-lifecycle-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function useRecords(load) {
  const [state, setState] = useState(initialLoad);
  const [requestId, setRequestId] = useState(0);
  const pendingChanges = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const changes = new Map();
    pendingChanges.current = changes;

    load(controller.signal).then(
      (records) => {
        if (controller.signal.aborted) return;

        // Apply local writes made during the request, including deletions missing from its snapshot.
        const byId = new Map(records.map((record) => [record.id, record]));
        for (const [id, record] of changes) {
          if (record === null) byId.delete(id);
          else byId.set(id, record);
        }

        pendingChanges.current = null;
        setState({ records: [...byId.values()], error: null, loading: false });
      },
      (error) => {
        if (controller.signal.aborted) return;
        pendingChanges.current = null;
        setState((current) => ({ ...current, error, loading: false }));
      },
    );

    return () => {
      controller.abort();
      pendingChanges.current = null;
    };
  }, [load, requestId]);

  function retry() {
    setState((current) => ({ ...current, error: null, loading: true }));
    setRequestId((current) => current + 1);
  }

  function saveRecord(record) {
    pendingChanges.current?.set(record.id, record);
    setState((current) => {
      const records = current.records.some(({ id }) => id === record.id)
        ? current.records.map((previous) => previous.id === record.id ? record : previous)
        : [...current.records, record];

      return { ...current, records };
    });
  }

  function removeRecord(id) {
    pendingChanges.current?.set(id, null);
    setState((current) => ({ ...current, records: current.records.filter((record) => record.id !== id) }));
  }

  return { ...state, retry, saveRecord, removeRecord };
}

export function Workspace() {
  const [route, setRoute] = useState(() => readRoute(window.location.hash));
  const [theme, setTheme] = useState(initialTheme);
  const [filters, setFilters] = useState(emptyFilters);
  const [activeDialog, setActiveDialog] = useState(null);
  const previousPage = useRef(route.page);
  const inventory = useRecords(api.listAssets);
  const directory = useRecords(api.listEmployees);
  const { records: assets, loading, error } = inventory;
  const { records: employees } = directory;
  const employeeNames = useMemo(() => new Map(employees.map(({ id, full_name }) => [id, full_name])), [employees]);
  const assignedEmployeeIds = useMemo(() => new Set(
    assets.map(({ assigned_employee_id }) => assigned_employee_id).filter((id) => id != null),
  ), [assets]);
  const categories = useMemo(() => getCategories(assets), [assets]);
  const visibleAssets = useMemo(() => filterAssets(assets, filters, employeeNames), [assets, filters, employeeNames]);
  const dialogAsset = activeDialog && assets.find(({ id }) => id === activeDialog.assetId);

  useEffect(() => {
    function syncRoute() {
      setActiveDialog(null);
      setRoute(readRoute(window.location.hash));
    }

    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const sidebarColor = getComputedStyle(root).getPropertyValue('--sidebar').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sidebarColor);
    try {
      window.localStorage.setItem('asset-lifecycle-theme', theme);
    } catch {
      // The current theme stays active for this session.
    }
  }, [theme]);

  useEffect(() => {
    document.title = `${pageTitles[route.page]} | Asset Lifecycle`;
    if (previousPage.current !== route.page) {
      document.getElementById('page-title')?.focus();
      window.scrollTo(0, 0);
      previousPage.current = route.page;
    }
  }, [route.page]);

  function openAssetAction(assetId, action, trigger) {
    if (action === 'history') {
      window.location.hash = hrefFor('asset-history', assetId);
      return;
    }

    setActiveDialog({ assetId, action, trigger });
  }

  async function refreshAssetAfterConflict(id) {
    try {
      inventory.saveRecord(await api.getAsset(id));
    } catch (error) {
      if (error.status === 404) {
        inventory.removeRecord(id);
        setActiveDialog(null);
      } else {
        inventory.retry();
      }
    }
  }

  function restoreActionFocus(event) {
    event.preventDefault();

    // A successful action can move the row out of the active status filter.
    const trigger = activeDialog?.trigger;
    const target = trigger?.isConnected ? trigger : document.getElementById('page-title');
    target?.focus();
  }

  function renderPage() {
    switch (route.page) {
      case 'create-asset':
        return <CreateAssetPage onCreated={inventory.saveRecord} />;
      case 'create-employee':
        return <CreateEmployeePage onCreated={directory.saveRecord} />;
      case 'employees':
        return (
          <EmployeesPage
            employees={employees}
            loading={directory.loading}
            error={directory.error}
            assignedEmployeeIds={assignedEmployeeIds}
            assignmentsReady={!loading && !error}
            onRetry={directory.retry}
            onUpdated={directory.saveRecord}
            onDeleted={directory.removeRecord}
          />
        );
      case 'asset-history':
        return <AssetHistoryPage assets={assets} assetId={route.assetId} loading={loading} error={error} onRetry={inventory.retry} />;
      case 'asset-inventory':
        return (
          <>
            <PageHeading
              title="Asset Inventory"
              description="Find assets, manage assignments, and update lifecycle status."
              action={<Button asChild><a href={hrefFor('create-asset')}><Plus aria-hidden="true" /> Create asset</a></Button>}
            />
            <AssetTable
              assets={visibleAssets}
              total={assets.length}
              loading={loading}
              error={error}
              employeeError={directory.error}
              employeeNames={employeeNames}
              filters={filters}
              categories={categories}
              onFilter={(key, value) => setFilters((current) => ({ ...current, [key]: value }))}
              onClear={() => setFilters(emptyFilters)}
              onRetry={inventory.retry}
              onRetryEmployees={directory.retry}
              onAssetAction={openAssetAction}
            />
          </>
        );
      default:
        return <Dashboard assets={assets} loading={loading} error={error} onRetry={inventory.retry} />;
    }
  }

  return (
    <DashboardShell page={route.page} theme={theme} onThemeChange={setTheme}>
      {renderPage()}

      {dialogAsset && route.page === 'asset-inventory' && activeDialog.action === 'delete' && (
        <DeleteAssetDialog
          asset={dialogAsset}
          onDeleted={inventory.removeRecord}
          onConflict={refreshAssetAfterConflict}
          onClose={() => setActiveDialog(null)}
          onCloseAutoFocus={restoreActionFocus}
        />
      )}

      {dialogAsset && route.page === 'asset-inventory' && activeDialog.action === 'edit' && (
        <EditAssetDialog
          asset={dialogAsset}
          onSaved={inventory.saveRecord}
          onClose={() => setActiveDialog(null)}
          onCloseAutoFocus={restoreActionFocus}
        />
      )}

      {dialogAsset && route.page === 'asset-inventory' && activeDialog.action !== 'delete' && activeDialog.action !== 'edit' && (
        <AssetActionDialog
          asset={dialogAsset}
          action={activeDialog.action}
          employees={employees}
          employeeLoading={directory.loading}
          employeeError={directory.error}
          onRetryEmployees={directory.retry}
          onUpdated={inventory.saveRecord}
          onConflict={refreshAssetAfterConflict}
          onClose={() => setActiveDialog(null)}
          onCloseAutoFocus={restoreActionFocus}
        />
      )}

      <Toaster theme={theme} />
    </DashboardShell>
  );
}
