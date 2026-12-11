'use client';

import { useCallback, useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Trash2, UserPlus, Users } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { formatBdtWithSymbol } from '@/lib/format';
import {
  useAddonSubscriptions,
  useDeleteAddonSubscription,
  useSaveAddonSubscription,
} from '../../hooks/use-catalog';
import {
  SUBSCRIPTION_STATUSES,
  type AddonSubscription,
  type SubscriptionStatus,
} from '../../catalog.types';
import { AssignAddonDialog } from './AssignAddonDialog';
import { billingLabel } from './addon-helpers';
import { Can } from '@/components/shared/Can';
import { useCan } from '@/lib/permissions';

export function SubscriptionsCard() {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | SubscriptionStatus>('');
  const [assignOpen, setAssignOpen] = useState(false);
  const [removing, setRemoving] = useState<AddonSubscription | null>(null);
  const subs = useAddonSubscriptions({ page, pageSize, search, filters: { status } });
  const save = useSaveAddonSubscription();
  const remove = useDeleteAddonSubscription();

  const onSearchChange = useCallback((v: string) => {
    setSearch(v);
    setPage(1);
  }, []);

  const { mutate: saveSub } = save;
  const canPurchase = useCan()('Addons.Purchase');
  const statusLabels = useMemo<Record<SubscriptionStatus, string>>(
    () => ({
      active: t('status.active', 'Active'),
      suspended: t('status.suspended', 'Suspended'),
      cancelled: t('status.cancelled', 'Cancelled'),
    }),
    [t],
  );
  const columns = useMemo<LegacyColumnDef<AddonSubscription, unknown>[]>(
    () => [
      {
        accessorKey: 'customerName',
        header: t('admin.ops.addons.colCustomer', 'Customer'),
        size: 180,
        cell: ({ row }) => (
          <div>
            <span className="text-foreground block text-xs font-semibold">
              {row.original.customerName || `#${row.original.customerId}`}
            </span>
            <span className="text-muted-foreground font-mono text-xs">
              {row.original.customerMobile}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'addonName',
        header: t('admin.ops.addons.colAddon', 'Add-on'),
        size: 170,
        cell: ({ row }) => (
          <div>
            <span className="text-foreground block text-xs font-medium">
              {row.original.addonName || '—'}
            </span>
            <span className="text-muted-foreground text-xs">
              {billingLabel(t, row.original.billingType)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'price',
        header: t('admin.ops.addons.colPrice', 'Price'),
        size: 100,
        cell: ({ row }) => (
          <CurrencyDisplay amount={row.original.price} className="text-xs font-semibold" />
        ),
      },
      {
        accessorKey: 'startDate',
        header: t('admin.ops.addons.colPeriod', 'Period'),
        size: 170,
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {row.original.startDate || '—'} →{' '}
            {row.original.endDate || t('admin.ops.addons.periodOpen', 'open')}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.customers.list.statusLabel', 'Status'),
        size: 140,
        cell: ({ row }) => (
          <Select
            items={statusLabels}
            value={row.original.status}
            disabled={!canPurchase}
            onValueChange={(v) =>
              v &&
              v !== row.original.status &&
              saveSub(
                { id: row.original.id, body: { status: v } },
                {
                  onSuccess: () =>
                    toast.success(
                      t('admin.ops.addons.subStatusChanged', 'Subscription {status}', {
                        status: statusLabels[v as SubscriptionStatus] ?? v,
                      }),
                    ),
                  onError: (err) => handleApiError(err),
                },
              )
            }
          >
            <SelectTrigger
              aria-label={t('admin.ops.addons.subStatus', 'Subscription status')}
              className="h-7 w-[140px] text-xs capitalize"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBSCRIPTION_STATUSES.map((s) => (
                <SelectItem key={s} value={s} className="text-xs capitalize">
                  {statusLabels[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ),
      },
      {
        id: 'actions',
        header: '',
        size: 60,
        cell: ({ row }) => (
          <Can code="Addons.Purchase">
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 h-7 px-2"
              onClick={() => setRemoving(row.original)}
              aria-label={t('admin.ops.addons.removeSub', 'Remove subscription')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        ),
      },
    ],
    [saveSub, t, statusLabels, canPurchase],
  );

  const summary = subs.data?.summary;

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="text-primary h-4 w-4" />{' '}
            {t('admin.ops.addons.subsTitle', 'Customer Subscriptions')}
          </CardTitle>
          <CardDescription className="text-xs">
            {summary
              ? t(
                  'admin.ops.addons.subsSummary',
                  '{active} active · {monthly} monthly recurring · {oneTime} one-time',
                  {
                    active: summary.active,
                    monthly: formatBdtWithSymbol(summary.monthlyRecurring),
                    oneTime: formatBdtWithSymbol(summary.oneTimeTotal),
                  },
                )
              : t('admin.ops.addons.subsHint', 'Which customers have which add-ons')}
          </CardDescription>
        </div>
        <Can code="Addons.Purchase">
          <Button size="sm" className="gap-1.5 text-xs" onClick={() => setAssignOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" /> {t('admin.ops.addons.assignBtn', 'Assign Add-on')}
          </Button>
        </Can>
      </CardHeader>
      <CardContent>
        {subs.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.ops.addons.subsLoadFailed', 'Failed to load subscriptions')}
            description={subs.error?.message}
            actionLabel={t('admin.customers.list.retry', 'Retry')}
            onAction={() => subs.refetch()}
          />
        ) : (
          <DataTable
            urlState
            columns={columns}
            data={subs.data?.items ?? []}
            isLoading={subs.isLoading}
            getRowId={(r) => r.id}
            searchPlaceholder={t(
              'admin.ops.addons.subsSearch',
              'Search customer, mobile or add-on...',
            )}
            emptyTitle={
              search || status
                ? t('admin.ops.addons.subsEmptyFiltered', 'No subscriptions match your filters')
                : t('admin.ops.addons.subsEmptyNone', 'No customer has an add-on yet')
            }
            enableColumnVisibility={false}
            server={{
              page,
              pageSize,
              total: subs.data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: (s) => {
                setPageSize(s);
                setPage(1);
              },
              search,
              onSearchChange,
            }}
            toolbarActions={
              <Select
                items={{ all: t('admin.ops.addons.allStatuses', 'All statuses'), ...statusLabels }}
                value={status || 'all'}
                onValueChange={(v) => {
                  setStatus(v && v !== 'all' ? (v as SubscriptionStatus) : '');
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t('admin.ops.addons.filterStatus', 'Filter by status')}
                  className="h-9 w-[150px] text-xs capitalize"
                >
                  <SelectValue>
                    {(v: string | null) =>
                      v && v !== 'all'
                        ? (statusLabels[v as SubscriptionStatus] ?? v)
                        : t('admin.ops.addons.allStatuses', 'All statuses')
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t('admin.ops.addons.allStatuses', 'All statuses')}
                  </SelectItem>
                  {SUBSCRIPTION_STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {statusLabels[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        )}
      </CardContent>
      <AssignAddonDialog open={assignOpen} onOpenChange={setAssignOpen} />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={t('admin.ops.addons.removeTitle', 'Remove this subscription?')}
        description={
          removing
            ? t('admin.ops.addons.removeDesc', '{addon} for {customer}', {
                addon: removing.addonName,
                customer: removing.customerName,
              })
            : undefined
        }
        confirmLabel={t('admin.ops.addons.remove', 'Remove')}
        destructive
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: () => {
              toast.success(t('admin.ops.addons.subRemoved', 'Subscription removed'));
              setRemoving(null);
            },
          })
        }
      />
    </Card>
  );
}
