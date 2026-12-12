'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  useAreaOptions,
  useCustomerActions,
  useCustomerSummary,
  useCustomers,
  useDeleteCustomer,
  useExportCustomers,
  usePrefetchCustomer,
  usePackageOptions,
  useRouterOptions,
  useSubAreaOptions,
} from '../hooks/use-customers';
import { QUICK_FILTER, useCustomerListUrl } from '../hooks/use-customer-list-url';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { SendSmsDialog } from '../components/SendSmsDialog';
import { TransferCustomersDialog } from '../components/TransferCustomersDialog';
import { VoiceSmsDialog } from '../components/VoiceSmsDialog';
import { buildCustomerColumns } from '../components/all-customers/customer-columns';
import { CustomerListHeaderActions } from '../components/all-customers/CustomerListHeaderActions';
import { CustomerKpiStrip } from '../components/all-customers/CustomerKpiStrip';
import { CustomerFiltersCard } from '../components/all-customers/CustomerFiltersCard';
import {
  BulkAccStatusDialog,
  BulkDeleteDialog,
  BulkPackageDialog,
  BulkRechargeDialog,
  BulkRouterDialog,
} from '../components/all-customers/BulkActionDialogs';
import type { BulkModal } from '../components/all-customers/list-helpers';
import type { Customer, CustomerListFilters } from '../types';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import type { RowSelectionState } from '@tanstack/react-table';
import { DataTable } from '@/features/shared/data-table';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

export function AllCustomersPage() {
  const t = useTranslations();
  const { state, update } = useCustomerListUrl();
  const statusFilter = state.status;

  // Search box: typed locally, written to the URL once the typing pauses.
  const [searchInput, setSearchInput] = useState(state.search);
  const debouncedSearch = useDebouncedValue(searchInput.trim());
  useEffect(() => {
    if (debouncedSearch !== state.search) update({ q: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  /** Scope filters shared by the list and the KPI summary. */
  const scopeFilters = useMemo<CustomerListFilters>(
    () => ({
      search: state.search || undefined,
      areaId: state.area !== 'all' ? state.area : undefined,
      subAreaId: state.subArea !== 'all' ? state.subArea : undefined,
      packageId: state.pkg !== 'all' ? state.pkg : undefined,
      routerId: state.router !== 'all' ? state.router : undefined,
      accessType: state.conn === 'pppoe' || state.conn === 'static' ? state.conn : undefined,
      resellerId: state.reseller || undefined,
    }),
    [state.search, state.area, state.subArea, state.pkg, state.router, state.conn, state.reseller],
  );
  const listFilters = useMemo<CustomerListFilters>(
    () => ({ ...scopeFilters, ...QUICK_FILTER[statusFilter], expiry: state.expiry !== 'all' ? state.expiry : undefined }),
    [scopeFilters, statusFilter, state.expiry],
  );

  const { data, isLoading, isError, isFetching, refetch } = useCustomers({ ...listFilters, page: state.page, perPage: state.pageSize });
  const summaryQuery = useCustomerSummary(scopeFilters);
  const areasQuery = useAreaOptions();
  const subAreasQuery = useSubAreaOptions(state.area !== 'all' ? state.area : undefined);
  const packagesQuery = usePackageOptions();
  const routersQuery = useRouterOptions();
  const deleteMutation = useDeleteCustomer();
  const exportMutation = useExportCustomers();
  const actions = useCustomerActions();
  const prefetchCustomer = usePrefetchCustomer();

  const rows = useMemo(() => data?.items ?? [], [data?.items]);
  const totalRows = data?.meta.total ?? 0;
  const summary = summaryQuery.data;

  // Bulk selection state (ids survive paging, so bulk actions can span pages)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selected = useMemo(() => Array.from(selectedIds), [selectedIds]);
  const rowSelection = useMemo<RowSelectionState>(() => Object.fromEntries(selected.map((id) => [id, true])), [selected]);

  // Delete & Bulk Action Modal States
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkModal, setBulkModal] = useState<BulkModal>(null);
  const [smsTargets, setSmsTargets] = useState<string[]>([]);

  // Bulk Action Form States
  const [targetRouter, setTargetRouter] = useState('');
  const [targetPackage, setTargetPackage] = useState('');
  const [targetAccStatus, setTargetAccStatus] = useState<'conn' | 'disconn'>('conn');
  const [rechargeUntil, setRechargeUntil] = useState('');
  const [rechargePackage, setRechargePackage] = useState('');

  const clearFilters = () => {
    setSearchInput('');
    update({ q: null, status: null, area: null, subArea: null, package: null, router: null, conn: null, expiry: null, resellerId: null });
  };

  const activeFilterCount = [
    statusFilter !== 'all',
    state.area !== 'all',
    state.subArea !== 'all',
    state.pkg !== 'all',
    state.router !== 'all',
    state.conn !== 'all',
    state.expiry !== 'all',
    Boolean(state.reseller),
    state.search !== '',
  ].filter(Boolean).length;

  const handleCopy = useCallback(
    (text: string, label: string) => {
      navigator.clipboard.writeText(text);
      toast.success(t('admin.customers.list.copied', '{label} copied to clipboard', { label }));
    },
    [t],
  );

  const finishBulk = () => {
    setBulkModal(null);
    setSelectedIds(new Set());
  };

  const openBulk = (modal: Exclude<BulkModal, null>) => {
    if (selectedIds.size === 0) {
      toast.error(t('admin.customers.list.selectFirst', 'Select customers first'));
      return;
    }
    if (modal === 'sms') setSmsTargets(selected);
    setBulkModal(modal);
  };

  const columns = useMemo<LegacyColumnDef<Customer, unknown>[]>(
    () => buildCustomerColumns({ t, handleCopy, prefetchCustomer, setSmsTargets, setBulkModal, setDeleteId }),
    [handleCopy, prefetchCustomer, t],
  );

  if (isLoading) return <PageSkeleton variant="table" rows={8} />;
  if (isError) {
    return (
      <EmptyState variant="error"
        title={t('admin.customers.list.loadFailed', 'Failed to load customers')}
        description={t('admin.customers.list.loadFailedHint', 'Could not fetch subscriber directory from backend.')}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const areaOptions = areasQuery.data ?? [];
  const packageOptions = packagesQuery.data ?? [];
  const routerOptions = routersQuery.data ?? [];
  const closeBulk = () => setBulkModal(null);

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Page Header with Action Toolbar */}
      <PageHeader
        title={t('admin.customers.list.title', 'Customer Directory')}
        subtitle={t('admin.customers.list.subtitle', 'Manage broadband subscribers, PPPoE credentials, bandwidth tiers, routers, and payment cycles')}
        breadcrumb={[
          { label: t('admin.customers.list.breadcrumbAdmin', 'Admin'), url: '/admin/dashboard' },
          { label: t('admin.customers.list.breadcrumbCustomers', 'Customers') },
        ]}
        actions={
          <CustomerListHeaderActions
            listFilters={listFilters}
            exportMutation={exportMutation}
            actions={actions}
            selectedCount={selectedIds.size}
            openBulk={openBulk}
          />
        }
      />

      {/* KPI Metric Strip (backend summary) */}
      <CustomerKpiStrip summary={summary} selectedCount={selectedIds.size} onClearSelection={() => setSelectedIds(new Set())} />

      {/* Multi-facet Toolbar & Filters */}
      <CustomerFiltersCard
        state={state}
        update={update}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        summary={summary}
        areaOptions={areaOptions}
        subAreaOptions={subAreasQuery.data ?? []}
        packageOptions={packageOptions}
        routerOptions={routerOptions}
        activeFilterCount={activeFilterCount}
        totalRows={totalRows}
        clearFilters={clearFilters}
      />

      {/* Customers Data Table (current server page) */}
      <div className={cn(isFetching && 'opacity-80')}>
        <DataTable
          columns={columns}
          data={rows}
          getRowId={(c) => c.id}
          enableRowSelection
          rowSelection={rowSelection}
          onRowSelectionChange={(next) => setSelectedIds(new Set(Object.keys(next).filter((id) => next[id])))}
          enableLayoutToggle={false}
          pageSizeOptions={[10, 20, 50, 100]}
          emptyTitle={activeFilterCount > 0 ? t('admin.customers.list.emptyFiltered', 'No matching subscribers') : t('admin.customers.list.emptyNone', 'No customers yet')}
          emptyDescription={
            activeFilterCount > 0
              ? t('admin.customers.list.emptyFilteredHint', 'Try clearing or relaxing your active search and filter combinations.')
              : t('admin.customers.list.emptyNoneHint', 'Add a customer or import them from Excel to get started.')
          }
          server={{
            page: state.page,
            pageSize: state.pageSize,
            total: totalRows,
            onPageChange: (page) => update({ page }),
            onPageSizeChange: (size) => update({ size }),
          }}
        />
      </div>

      {/* ── Single Delete Confirmation Dialog ──────────────────────── */}
      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t('admin.customers.list.deleteTitle', 'Delete Customer Account')}
        description={t('admin.customers.list.deleteHint', 'Are you sure you want to remove this subscriber? This removes their PPPoE secret from the router and deletes the account.')}
        confirmLabel={t('admin.customers.list.deleteConfirm', 'Confirm Delete')}
        destructive
        onConfirm={async () => {
          if (deleteId) {
            await deleteMutation.mutateAsync(deleteId);
            setDeleteId(null);
          }
        }}
      />

      {/* ── SMS Dialog (bulk or single) ─────────────────────────────── */}
      <SendSmsDialog
        open={bulkModal === 'sms'}
        onOpenChange={(o) => !o && setBulkModal(null)}
        ids={smsTargets}
        title={t('admin.customers.list.sendSms', 'Send SMS')}
      />

      <VoiceSmsDialog open={bulkModal === 'voice'} onOpenChange={(o) => !o && setBulkModal(null)} ids={selected} onDone={finishBulk} />
      <TransferCustomersDialog open={bulkModal === 'transfer'} onOpenChange={(o) => !o && setBulkModal(null)} ids={selected} onDone={finishBulk} />

      {/* ── Bulk Migrate Router Dialog ──────────────────────────────── */}
      <BulkRouterDialog
        open={bulkModal === 'router'}
        onClose={closeBulk}
        selected={selected}
        count={selectedIds.size}
        onDone={finishBulk}
        routerOptions={routerOptions}
        loading={routersQuery.isLoading}
        value={targetRouter}
        onValueChange={setTargetRouter}
        mutation={actions.bulkUpdateRouter}
      />

      {/* ── Bulk Change Package Dialog ──────────────────────────────── */}
      <BulkPackageDialog
        open={bulkModal === 'package'}
        onClose={closeBulk}
        selected={selected}
        count={selectedIds.size}
        onDone={finishBulk}
        packageOptions={packageOptions}
        loading={packagesQuery.isLoading}
        value={targetPackage}
        onValueChange={setTargetPackage}
        mutation={actions.bulkChangePackage}
      />

      {/* ── Bulk Account Status Dialog ──────────────────────────────── */}
      <BulkAccStatusDialog
        open={bulkModal === 'accStatus'}
        onClose={closeBulk}
        selected={selected}
        count={selectedIds.size}
        onDone={finishBulk}
        value={targetAccStatus}
        onValueChange={setTargetAccStatus}
        mutation={actions.bulkConnStatus}
      />

      {/* ── Bulk Recharge Dialog ────────────────────────────────────── */}
      <BulkRechargeDialog
        open={bulkModal === 'recharge'}
        onClose={closeBulk}
        selected={selected}
        count={selectedIds.size}
        onDone={finishBulk}
        packageOptions={packageOptions}
        until={rechargeUntil}
        onUntilChange={setRechargeUntil}
        packageId={rechargePackage}
        onPackageIdChange={setRechargePackage}
        mutation={actions.bulkRecharge}
      />

      {/* ── Bulk Delete Confirmation Dialog ─────────────────────────── */}
      <BulkDeleteDialog
        open={bulkModal === 'delete'}
        onClose={closeBulk}
        selected={selected}
        count={selectedIds.size}
        onDone={finishBulk}
        mutation={actions.bulkDelete}
      />
    </div>
  );
}
