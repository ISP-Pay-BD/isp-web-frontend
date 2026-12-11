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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { speed, taka } from '@/features/admin/guest-wifi/types';
import { SubscriptionPlanDialog } from '../components/SubscriptionPlanDialog';
import {
  useDeleteSubscriptionPlan,
  useSubscriptionPlans,
  useSubscriptions,
} from '../hooks/useGuestPayments';
import { moneyStatusTone, when } from '../lib';
import type { GuestSubscription, SubscriptionPlan, SubscriptionStatus } from '../types';

const ALL = '__all__';

type Translate = ReturnType<typeof useLocale>['t'];

function subStatusLabel(t: Translate, s: SubscriptionStatus): string {
  if (s === 'active') return t('admin.guestPay.status.active', 'Running');
  if (s === 'pending') return t('admin.guestPay.status.pending', 'Waiting for payment');
  if (s === 'expired') return t('admin.guestPay.status.expired', 'Ended');
  return t('admin.guestPay.status.cancelled', 'Cancelled');
}

/** Monthly guest subscriptions: plans for sale and who bought them. */
export function GuestSubscriptionsPage() {
  const { t } = useLocale();
  const plans = useSubscriptionPlans();
  const remove = useDeleteSubscriptionPlan();
  const [status, setStatus] = useState('');
  const [phone, setPhone] = useState('');
  const subs = useSubscriptions(status, phone.replace(/\D/g, '').length >= 11 ? phone : '');
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<SubscriptionPlan | null>(null);

  const statusLabel = (s: SubscriptionStatus) => subStatusLabel(t, s);

  const planColumns = useMemo<LegacyColumnDef<SubscriptionPlan, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.guestPay.subs.colPlan', 'Plan'),
        enableHiding: false,
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'priceCents',
        header: t('admin.guestPay.subs.colPrice', 'Price'),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{taka(row.original.priceCents)}</span>
        ),
      },
      {
        accessorKey: 'days',
        header: t('admin.guestPay.subs.colDays', 'Days'),
        cell: ({ row }) => <span className="text-xs">{row.original.days}</span>,
      },
      {
        accessorKey: 'downKbps',
        header: t('admin.guestPay.subs.colSpeed', 'Speed'),
        cell: ({ row }) =>
          row.original.downKbps || row.original.upKbps ? (
            <span className="font-mono text-xs">
              ↓{speed(row.original.downKbps)} ↑{speed(row.original.upKbps)}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">
              {t('admin.guestPay.subs.spotSpeed', 'Spot default')}
            </span>
          ),
      },
      {
        accessorKey: 'active',
        header: t('admin.guestPay.subs.colActive', 'On sale'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.active ? 'success' : 'neutral'}>
            {row.original.active ? t('admin.guestPay.on', 'On') : t('admin.guestPay.off', 'Off')}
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

  const subColumns = useMemo<LegacyColumnDef<GuestSubscription, unknown>[]>(
    () => [
      {
        accessorKey: 'phone',
        header: t('admin.guestPay.subs.colPhone', 'Phone'),
        enableHiding: false,
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone ?? '—'}</span>,
      },
      {
        accessorKey: 'planName',
        header: t('admin.guestPay.subs.colPlan', 'Plan'),
        cell: ({ row }) => <span className="text-xs">{row.original.planName ?? '—'}</span>,
      },
      {
        accessorKey: 'amountCents',
        header: t('admin.guestPay.subs.colAmount', 'Paid'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {taka(row.original.amountCents)}
            {row.original.gateway ? ` · ${row.original.gateway}` : ''}
          </span>
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: t('admin.guestPay.subs.colPeriod', 'Period (UTC)'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {when(row.original.startsAt)} → {when(row.original.expiresAt)}
          </span>
        ),
      },
      {
        accessorKey: 'spotName',
        header: t('admin.guestPay.subs.colSpot', 'Bought at'),
        cell: ({ row }) => <span className="text-xs">{row.original.spotName ?? '—'}</span>,
      },
      {
        accessorKey: 'status',
        header: t('admin.guestPay.subs.colStatus', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={moneyStatusTone(row.original.status)}>
            {subStatusLabel(t, row.original.status)}
          </Badge>
        ),
      },
    ],
    [t],
  );

  const statusItems = [
    { value: ALL, label: t('admin.guestPay.all', 'All') },
    ...(['active', 'pending', 'expired', 'cancelled'] as const).map((s) => ({
      value: s,
      label: statusLabel(s),
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestPay.subs.title', 'Guest subscriptions')}
        subtitle={t(
          'admin.guestPay.subs.subtitle',
          'Monthly passes: one phone number gets internet at every hotspot until the period ends.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Subscriptions' },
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
              {t('admin.guestPay.subs.addPlan', 'Add subscription plan')}
            </Button>
          </Can>
        }
      />
      <GuestNav />

      {plans.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestPay.loadFailed', 'Could not load this page')}
          description={plans.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => plans.refetch()}
        />
      ) : (
        <DataTable
          columns={planColumns}
          data={plans.data ?? []}
          isLoading={plans.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestPay.subs.searchPlans', 'Search plans...')}
          emptyTitle={t('admin.guestPay.subs.noPlans', 'No subscription plans')}
          emptyDescription={t(
            'admin.guestPay.subs.noPlansDesc',
            'Add one, for example 30 days for 300 BDT.',
          )}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{t('admin.guestPay.subs.soldTitle', 'Subscribers')}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="gs-status">{t('admin.guestPay.subs.colStatus', 'Status')}</Label>
            <Select
              value={status || ALL}
              onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
              items={statusItems}
            >
              <SelectTrigger id="gs-status" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gs-phone">{t('admin.guestPay.subs.colPhone', 'Phone')}</Label>
            <Input
              id="gs-phone"
              className="w-48"
              inputMode="tel"
              placeholder="01XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
        {subs.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.guestPay.loadFailed', 'Could not load this page')}
            description={subs.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => subs.refetch()}
          />
        ) : (
          <DataTable
            columns={subColumns}
            data={subs.data ?? []}
            isLoading={subs.isLoading}
            getRowId={(r) => String(r.id)}
            searchPlaceholder={t('admin.guestPay.subs.search', 'Search subscribers...')}
            emptyTitle={t('admin.guestPay.subs.empty', 'No subscribers yet')}
            emptyDescription={t(
              'admin.guestPay.subs.emptyDesc',
              'Guests buy a subscription from the hotspot sign-in page.',
            )}
          />
        )}
      </section>

      <SubscriptionPlanDialog open={formOpen} onOpenChange={setFormOpen} plan={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.guestPay.subs.deleteTitle', 'Delete this plan?')}
        description={t(
          'admin.guestPay.subs.deleteDesc',
          'A plan that already has sales is switched off instead of deleted.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.guestPay.subs.planDeleted', 'Plan removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
