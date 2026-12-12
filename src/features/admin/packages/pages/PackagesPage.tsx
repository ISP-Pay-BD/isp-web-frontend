'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Plus, Trash2 } from 'lucide-react';
import { usePackageMutations, usePackageSummary, usePackages } from '../hooks/use-packages';
import { usePackageFormDialog } from '../hooks/use-package-form-dialog';
import { usePackageLabels } from '../hooks/use-package-labels';
import type { IspPackage } from '../types';
import type { PackageViewMode, StatusFilter, VisibilityFilter } from '../components/package-helpers';
import { buildPackageColumns } from '../components/package-columns';
import { PackageKpiRibbon } from '../components/PackageKpiRibbon';
import { PackagesToolbar } from '../components/PackagesToolbar';
import { PackageGridCard } from '../components/PackageGridCard';
import { PackageInspectorSheet } from '../components/PackageInspectorSheet';
import { PackageFormDialog } from '../components/PackageFormDialog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Can } from '@/components/shared/Can';
import { DataTable } from '@/features/shared/data-table';
import { TablePagination } from '@/components/shared/TablePagination';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n/locale-context';

export function PackagesPage() {
  const { t } = useLocale();
  const { cycleLabel, statusLabel } = usePackageLabels();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('all');
  const [viewMode, setViewMode] = useState<PackageViewMode>('table');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim());
  const [pageSize, setPageSize] = useState(20);
  const pageKey = `${statusFilter}|${visibilityFilter}|${debouncedSearch}|${pageSize}`;
  const [pageState, setPageState] = useState({ key: pageKey, page: 1 });
  const page = pageState.key === pageKey ? pageState.page : 1;

  const { data, isLoading, isError, error, isFetching, refetch } = usePackages({
    page,
    perPage: pageSize,
    search: debouncedSearch,
    status: statusFilter,
    visibility: visibilityFilter,
  });
  const summaryQuery = usePackageSummary();
  const m = usePackageMutations();

  const [selectedPkg, setSelectedPkg] = useState<IspPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IspPackage | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const { form, dialogOpen, setDialogOpen, editPkg, openCreate, openEdit, onSubmit } =
    usePackageFormDialog(m);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = form;

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const summary = summaryQuery.data;
  const kpi = (n: number | undefined) => (summary ? (n ?? 0) : '…');
  const allVisibleSelected = items.length > 0 && items.every((p) => selectedIds.includes(p.id));

  const columns = useMemo<LegacyColumnDef<IspPackage, unknown>[]>(
    () =>
      buildPackageColumns({
        t,
        cycleLabel,
        onSelect: setSelectedPkg,
        onEdit: openEdit,
        onDelete: setDeleteTarget,
        selectedIds,
        allVisibleSelected,
        onToggleAll: (checked) => setSelectedIds(checked ? items.map((p) => p.id) : []),
        onToggleOne: (id, checked) =>
          setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id))),
      }),
    [allVisibleSelected, cycleLabel, items, openEdit, selectedIds, t],
  );

  if (isLoading) return <PageSkeleton variant="cards" rows={6} />;
  if (isError) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.packages.page.loadFailed', 'Failed to load packages')}
        description={errorMessage(
          error,
          t('admin.packages.page.loadFailedHint', 'Could not fetch package catalog from backend.'),
        )}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title={t('admin.packages.page.title', 'Internet Packages & Bandwidth Tiers')}
        subtitle={t(
          'admin.packages.page.subtitle',
          'Manage subscriber broadband packages, MikroTik profiles and prices',
        )}
        breadcrumb={[
          { label: t('admin.customers.list.breadcrumbAdmin', 'Admin'), url: '/admin/dashboard' },
          { label: t('common.crumb.billing', 'Billing') },
          { label: t('nav.packages', 'Packages') },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <Can menu="packages" action="delete">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setBulkDeleteOpen(true)}
                  className="gap-1.5 text-xs font-semibold shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {t('admin.packages.page.deleteSelected', 'Delete ({n})', { n: selectedIds.length })}
                </Button>
              </Can>
            )}
            <Can menu="packages" action="create">
              <Button
                size="sm"
                onClick={openCreate}
                className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 text-xs font-semibold shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" /> {t('admin.packages.page.add', 'Add Package')}
              </Button>
            </Can>
          </div>
        }
      />

      {/* KPI Ribbon (backend summary over every package) */}
      <PackageKpiRibbon summary={summary} kpi={kpi} />

      {/* Control Bar: Search + Status Pills + View Toggle */}
      <PackagesToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        visibilityFilter={visibilityFilter}
        onVisibilityFilterChange={setVisibilityFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        summary={summary}
        kpi={kpi}
      />

      {/* Main Content Area */}
      {items.length === 0 ? (
        <EmptyState
          title={
            debouncedSearch || statusFilter !== 'all'
              ? t('admin.packages.page.emptyFiltered', 'No packages found')
              : t('admin.packages.page.emptyNone', 'No packages yet')
          }
          description={
            debouncedSearch || statusFilter !== 'all'
              ? t('admin.packages.page.emptyFilteredHint', 'No packages match your filter.')
              : t(
                  'admin.packages.page.emptyNoneHint',
                  'Create the first package customers can subscribe to.',
                )
          }
          actionLabel={t('admin.packages.page.add', 'Add Package')}
          onAction={openCreate}
        />
      ) : viewMode === 'table' ? (
        <div className={cn('transition-opacity', isFetching && 'opacity-80')}>
          <DataTable
            columns={columns}
            data={items}
            getRowId={(row) => row.id}
            server={{
              page,
              pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: (p) => setPageState({ key: pageKey, page: p }),
              onPageSizeChange: setPageSize,
            }}
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((pkg) => (
            <PackageGridCard
              key={pkg.id}
              pkg={pkg}
              cycleLabel={cycleLabel}
              statusLabel={statusLabel}
              onSelect={setSelectedPkg}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {viewMode === 'grid' && (data?.meta.total ?? 0) > 0 && (
        <TablePagination
          currentPage={page}
          pageSize={pageSize}
          totalItems={data?.meta.total ?? 0}
          onPageChange={(p) => setPageState({ key: pageKey, page: p })}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      )}

      {/* Package Inspector Sheet */}
      <PackageInspectorSheet
        selectedPkg={selectedPkg}
        onSelectedPkgChange={setSelectedPkg}
        cycleLabel={cycleLabel}
        statusLabel={statusLabel}
        onEdit={openEdit}
      />

      {/* Package Create & Edit Dialog */}
      <PackageFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editPkg={editPkg}
        register={register}
        handleSubmit={handleSubmit}
        onSubmit={onSubmit}
        setValue={setValue}
        pricingType={watch('pricing_type')}
        status={watch('status')}
        visibility={watch('visibility')}
        errors={errors}
        isSubmitting={isSubmitting}
        cycleLabel={cycleLabel}
        statusLabel={statusLabel}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('admin.packages.page.deleteTitle', 'Delete Package')}
        description={
          deleteTarget && deleteTarget.subscriberCount > 0
            ? t(
                'admin.packages.page.deleteWithCustomers',
                '{n} customers are on this package and will need reassignment. Delete it anyway?',
                { n: deleteTarget.subscriberCount },
              )
            : t('admin.packages.page.deleteHint', 'Are you sure you want to delete this package?')
        }
        confirmLabel={t('admin.packages.page.deleteTitle', 'Delete Package')}
        destructive
        onConfirm={async () => {
          if (deleteTarget) {
            await m.remove.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={t('admin.packages.page.bulkDeleteTitle', 'Delete Selected Packages')}
        description={t('admin.packages.page.bulkDeleteDesc', 'Are you sure you want to delete {n} selected package(s)?', { n: selectedIds.length })}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={async () => {
          await m.bulkRemove.mutateAsync(selectedIds);
          setSelectedIds([]);
          setBulkDeleteOpen(false);
        }}
      />
    </div>
  );
}
