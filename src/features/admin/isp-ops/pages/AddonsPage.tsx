'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Layers, Plus, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { CardGridSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { TablePagination } from '@/components/shared/TablePagination';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { useAddons, useDeleteCatalogItem, useSaveCatalogItem } from '../hooks/use-catalog';
import type { Addon } from '../catalog.types';
import { CARD_PAGE_SIZE, type CategoryFilter, type StatusFilter } from '../components/addons/addon-helpers';
import { AddonFormDialog } from '../components/addons/AddonFormDialog';
import { SubscriptionsCard } from '../components/addons/SubscriptionsCard';
import { AddonKpiGrid } from '../components/addons/AddonKpiGrid';
import { AddonFilterToolbar } from '../components/addons/AddonFilterToolbar';
import { AddonProductCard } from '../components/addons/AddonProductCard';
import { AddonInspectorSheet } from '../components/addons/AddonInspectorSheet';
import { Can } from '@/components/shared/Can';

export function AddonsPage() {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300); // debounce server search
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch, isFetching } = useAddons({
    page,
    pageSize: CARD_PAGE_SIZE,
    search,
    filters: {
      category: categoryFilter === 'all' ? undefined : categoryFilter,
      active: statusFilter === 'all' ? undefined : statusFilter === 'active' ? 1 : 0,
    },
  });
  const save = useSaveCatalogItem('addons');
  const remove = useDeleteCatalogItem('addons');

  const [selectedAddon, setSelectedAddon] = useState<Addon | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Addon | null>(null);
  const [deleting, setDeleting] = useState<Addon | null>(null);

  const addons = data?.items ?? [];
  const stats = data?.summary;

  const openForm = (a: Addon | null) => {
    setEditing(a);
    setFormOpen(true);
  };

  const toggleStatus = (a: Addon) =>
    save.mutate(
      { id: a.id, body: { active: !a.active } },
      {
        onSuccess: () => {
          toast.success(
            a.active
              ? t('admin.ops.addons.toastDeactivated', '"{name}" deactivated', { name: a.name })
              : t('admin.ops.addons.toastActivated', '"{name}" activated', { name: a.name }),
          );
          setSelectedAddon(null);
        },
        onError: (err) => handleApiError(err),
      },
    );

  const resetFilters = () => {
    setSearchInput('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  if (isLoading) return <CardGridSkeleton />;
  if (isError || !stats) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.ops.addons.loadFailed', 'Failed to load add-ons')}
        description={error?.message}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={t('admin.ops.addons.title', 'VAS & Add-on Products')}
        subtitle={t('admin.ops.addons.subtitle', 'Manage sellable OTT subscriptions, IPTV channel packages, public static IPs, and hardware leases.')}
        breadcrumb={[
          { label: t('common.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          { label: t('common.crumb.addons_vas', 'Addons & VAS') },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="text-xs border-border/80 hover:bg-accent gap-1.5">
              <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
              {t('admin.ops.addons.refresh', 'Refresh')}
            </Button>
            <Can code="Services.Manage">
              <Button size="sm" onClick={() => openForm(null)} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-sm text-xs h-9 gap-1.5">
                <Plus className="h-4 w-4" />
                {t('admin.ops.addons.newAddon', 'New Add-on')}
              </Button>
            </Can>
          </div>
        }
      />

      <AddonKpiGrid stats={stats} />

      {/* Filter Toolbar */}
      <AddonFilterToolbar
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={(v) => {
          setCategoryFilter(v);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(v) => {
          setStatusFilter(v);
          setPage(1);
        }}
      />

      {addons.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-10 w-10 text-muted-foreground" />}
          title={search || categoryFilter !== 'all' || statusFilter !== 'all' ? t('admin.ops.addons.emptyFiltered', 'No add-on products match') : t('admin.ops.addons.emptyNone', 'No add-on products yet')}
          description={t('admin.ops.addons.emptyDesc', 'Create a catalog add-on, or clear the filters.')}
          actionLabel={t('admin.ops.addons.clearFilters', 'Clear Filters')}
          onAction={resetFilters}
        />
      ) : (
        <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 transition-opacity', isFetching && 'opacity-60')}>
          {addons.map((addon) => (
            <AddonProductCard
              key={addon.id}
              addon={addon}
              onInspect={setSelectedAddon}
              onEdit={openForm}
              onToggleStatus={toggleStatus}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}
      {(data?.meta.total ?? 0) > CARD_PAGE_SIZE && (
        <TablePagination
          currentPage={page}
          pageSize={CARD_PAGE_SIZE}
          pageSizeOptions={[CARD_PAGE_SIZE]}
          totalItems={data?.meta.total ?? 0}
          onPageChange={setPage}
          onPageSizeChange={() => setPage(1)}
        />
      )}

      <SubscriptionsCard />

      {/* Inspector Drawer */}
      <AddonInspectorSheet
        selectedAddon={selectedAddon}
        onClose={() => setSelectedAddon(null)}
        togglePending={save.isPending}
        onToggleStatus={toggleStatus}
        onEdit={openForm}
      />

      <AddonFormDialog addon={editing} open={formOpen} onOpenChange={setFormOpen} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.ops.addons.deleteTitle', 'Delete {name}?', { name: deleting?.name ?? t('admin.ops.addons.addonFallback', 'add-on') })}
        description={t('admin.ops.addons.deleteDesc', 'Only add-ons that were never assigned can be deleted; deactivate it otherwise.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(t('admin.ops.addons.deleted', 'Add-on deleted'));
              setDeleting(null);
            },
          })
        }
      />
    </div>
  );
}
