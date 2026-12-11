'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '../components/GuestNav';
import { PlanFormDialog } from '../components/PlanFormDialog';
import { useDeletePlan, useGuestPlans } from '../hooks/useGuestWifi';
import { dataCap, duration, speed, taka, type GuestPlan } from '../types';

export function GuestPlansPage() {
  const { t } = useLocale();
  const plans = useGuestPlans();
  const remove = useDeletePlan();
  const [editing, setEditing] = useState<GuestPlan | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<GuestPlan | null>(null);

  const columns = useMemo<LegacyColumnDef<GuestPlan, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.guestWifi.plans.colName', 'Plan'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-foreground text-sm font-medium">{row.original.name}</span>
        ),
      },
      {
        accessorKey: 'priceCents',
        header: t('admin.guestWifi.plans.colPrice', 'Price'),
        cell: ({ row }) => (
          <span className="font-mono text-sm tabular-nums">{taka(row.original.priceCents)}</span>
        ),
      },
      {
        accessorKey: 'durationMinutes',
        header: t('admin.guestWifi.plans.colDuration', 'Length'),
        cell: ({ row }) => (
          <span className="text-xs">{duration(row.original.durationMinutes)}</span>
        ),
      },
      {
        accessorKey: 'dataLimitMb',
        header: t('admin.guestWifi.plans.colData', 'Data'),
        cell: ({ row }) => (
          <span className="text-xs">
            {dataCap(row.original.dataLimitMb) ?? t('admin.guestWifi.unlimited', 'Unlimited')}
          </span>
        ),
      },
      {
        accessorKey: 'downKbps',
        header: t('admin.guestWifi.plans.colSpeed', 'Speed'),
        cell: ({ row }) =>
          row.original.downKbps || row.original.upKbps ? (
            <span className="font-mono text-xs">
              ↓{speed(row.original.downKbps)} ↑{speed(row.original.upKbps)}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">
              {t('admin.guestWifi.plans.spotSpeed', 'Spot default')}
            </span>
          ),
      },
      {
        accessorKey: 'active',
        header: t('admin.guestWifi.plans.colActive', 'On sale'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.active ? 'success' : 'neutral'}>
            {row.original.active
              ? t('admin.guestWifi.plans.onSale', 'On sale')
              : t('admin.guestWifi.plans.off', 'Off')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.edit', 'Edit')}
                onClick={() => {
                  setEditing(row.original);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Can>
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.delete', 'Delete')}
                onClick={() => setDeleting(row.original)}
              >
                <Trash2 className="text-destructive h-4 w-4" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.plans.title', 'Guest plans')}
        subtitle={t(
          'admin.guestWifi.plans.subtitle',
          'Passes guests can buy with bKash, and the plans vouchers are printed from.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Plans' },
        ]}
        actions={
          <Can code="GuestWifi.Configure">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.guestWifi.plans.add', 'Add plan')}
            </Button>
          </Can>
        }
      />
      <GuestNav />
      {plans.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={plans.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => plans.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={plans.data ?? []}
          isLoading={plans.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestWifi.plans.search', 'Search plans...')}
          emptyTitle={t('admin.guestWifi.plans.empty', 'No plans yet')}
          emptyDescription={t(
            'admin.guestWifi.plans.emptyDesc',
            'Add a plan, for example 1 hour for 10 BDT or 1 day for 30 BDT.',
          )}
        />
      )}
      <PlanFormDialog open={formOpen} onOpenChange={setFormOpen} plan={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.guestWifi.plans.deleteTitle', 'Delete this plan?')}
        description={t(
          'admin.guestWifi.plans.deleteDesc',
          'A plan that already has sales is switched off instead of deleted.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.guestWifi.plans.deleted', 'Plan removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
