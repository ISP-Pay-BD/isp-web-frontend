'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Download, LineChart } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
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
import { when } from '@/features/admin/radius/types';
import { downloadCsv } from '@/features/admin/hotspot/utils';
import { GuestNav } from '../components/GuestNav';
import { GuestUsageDrawer } from '@/features/admin/network-watch/components/GuestUsageDrawer';
import { useGuestPurchases, useGuestSpots } from '../hooks/useGuestWifi';
import { duration, purchaseTone, taka, type GuestPurchase } from '../types';

const ALL = 'all';

export function GuestSalesPage() {
  const { t } = useLocale();
  const spots = useGuestSpots();
  const [spotId, setSpotId] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [usageOf, setUsageOf] = useState<GuestPurchase | null>(null);
  const sales = useGuestPurchases({
    spotId: spotId ? Number(spotId) : undefined,
    status,
    kind,
    from,
    to,
  });

  const kindLabel = (k: GuestPurchase['kind']) =>
    k === 'plan'
      ? t('admin.guestWifi.kind.plan', 'bKash pass')
      : k === 'trial'
        ? t('admin.guestWifi.kind.trial', 'Free trial')
        : t('admin.guestWifi.kind.voucher', 'Voucher');

  const statusLabel = (s: GuestPurchase['status']) =>
    s === 'unused'
      ? t('admin.guestWifi.status.unused', 'Unused')
      : s === 'active'
        ? t('admin.guestWifi.status.active', 'In use')
        : s === 'expired'
          ? t('admin.guestWifi.status.expired', 'Used up')
          : s === 'void'
            ? t('admin.guestWifi.status.void', 'Void')
            : s === 'pending'
              ? t('admin.guestWifi.status.pending', 'Waiting for payment')
              : t('admin.guestWifi.status.cancelled', 'Cancelled');

  const columns = useMemo<LegacyColumnDef<GuestPurchase, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.guestWifi.sales.colWhen', 'When'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'phone',
        header: t('admin.guestWifi.sales.colGuest', 'Guest'),
        enableHiding: false,
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone ?? '—'}</span>,
      },
      {
        accessorKey: 'spotName',
        header: t('admin.guestWifi.sales.colSpot', 'Spot'),
        cell: ({ row }) => <span className="text-xs">{row.original.spotName ?? '—'}</span>,
      },
      {
        accessorKey: 'kind',
        header: t('admin.guestWifi.sales.colKind', 'Type'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{kindLabel(row.original.kind)}</p>
            <p className="text-muted-foreground">
              {row.original.planName ?? ''} {duration(row.original.durationMinutes)}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'amountCents',
        header: t('admin.guestWifi.sales.colAmount', 'Amount'),
        cell: ({ row }) => (
          <span className="font-mono text-sm tabular-nums">{taka(row.original.amountCents)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestWifi.sales.colStatus', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={purchaseTone(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'gatewayTrx',
        header: t('admin.guestWifi.sales.colTrx', 'bKash TrxID'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.gatewayTrx ?? row.original.voucherCode ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: t('admin.guestWifi.sales.colExpires', 'Ends'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.expiresAt ? when(row.original.expiresAt) : '—'}
          </span>
        ),
      },
      {
        id: 'usage',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'active' || row.original.status === 'expired' ? (
            <Button size="sm" variant="ghost" onClick={() => setUsageOf(row.original)}>
              <LineChart className="mr-1 h-3.5 w-3.5" />
              {t('admin.networkWatch.drawer.open', 'Usage')}
            </Button>
          ) : null,
      },
    ],
    // kindLabel/statusLabel only depend on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const rows = sales.data ?? [];
  const paidTotal = rows
    .filter((r) => r.kind === 'plan' && (r.status === 'active' || r.status === 'expired'))
    .reduce((s, r) => s + r.amountCents, 0);

  const exportCsv = () =>
    downloadCsv(
      'guest-wifi-sales.csv',
      [
        'id',
        'created',
        'phone',
        'spot',
        'kind',
        'plan',
        'minutes',
        'amount',
        'status',
        'trx',
        'voucher',
        'expires',
      ],
      rows.map((r) => [
        r.id,
        r.createdAt,
        r.phone ?? '',
        r.spotName ?? '',
        r.kind,
        r.planName ?? '',
        r.durationMinutes,
        (r.amountCents / 100).toFixed(2),
        r.status,
        r.gatewayTrx ?? '',
        r.voucherCode ?? '',
        r.expiresAt ?? '',
      ]),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.sales.title', 'Guest sales')}
        subtitle={t(
          'admin.guestWifi.sales.subtitle',
          'Every trial, bKash pass and voucher used on a guest spot.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Sales' },
        ]}
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
            <Download className="mr-1.5 h-4 w-4" />
            {t('admin.guestWifi.exportCsv', 'Export CSV')}
          </Button>
        }
      />
      <GuestNav />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="s-spot">{t('admin.guestWifi.sales.colSpot', 'Spot')}</Label>
          <Select
            value={spotId || ALL}
            onValueChange={(x) => setSpotId(x && x !== ALL ? String(x) : '')}
            items={[
              { value: ALL, label: t('admin.guestWifi.all', 'All') },
              ...(spots.data ?? []).map((s) => ({ value: String(s.id), label: s.name })),
            ]}
          >
            <SelectTrigger id="s-spot" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestWifi.all', 'All')}</SelectItem>
              {(spots.data ?? []).map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-kind">{t('admin.guestWifi.sales.colKind', 'Type')}</Label>
          <Select
            value={kind || ALL}
            onValueChange={(x) => setKind(x && x !== ALL ? String(x) : '')}
            items={[
              { value: ALL, label: t('admin.guestWifi.all', 'All') },
              { value: 'plan', label: kindLabel('plan') },
              { value: 'trial', label: kindLabel('trial') },
              { value: 'voucher', label: kindLabel('voucher') },
            ]}
          >
            <SelectTrigger id="s-kind" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestWifi.all', 'All')}</SelectItem>
              <SelectItem value="plan">{t('admin.guestWifi.kind.plan', 'bKash pass')}</SelectItem>
              <SelectItem value="trial">{t('admin.guestWifi.kind.trial', 'Free trial')}</SelectItem>
              <SelectItem value="voucher">
                {t('admin.guestWifi.kind.voucher', 'Voucher')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-status">{t('admin.guestWifi.sales.colStatus', 'Status')}</Label>
          <Select
            value={status || ALL}
            onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
            items={[
              { value: ALL, label: t('admin.guestWifi.all', 'All') },
              ...(['pending', 'active', 'expired', 'cancelled'] as const).map((s) => ({
                value: s,
                label: statusLabel(s),
              })),
            ]}
          >
            <SelectTrigger id="s-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestWifi.all', 'All')}</SelectItem>
              <SelectItem value="pending">
                {t('admin.guestWifi.status.pending', 'Waiting for payment')}
              </SelectItem>
              <SelectItem value="active">{t('admin.guestWifi.status.active', 'In use')}</SelectItem>
              <SelectItem value="expired">
                {t('admin.guestWifi.status.expired', 'Used up')}
              </SelectItem>
              <SelectItem value="cancelled">
                {t('admin.guestWifi.status.cancelled', 'Cancelled')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-from">{t('admin.guestWifi.sales.from', 'From')}</Label>
          <Input
            id="s-from"
            type="date"
            className="w-40"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-to">{t('admin.guestWifi.sales.to', 'To')}</Label>
          <Input
            id="s-to"
            type="date"
            className="w-40"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <p className="text-muted-foreground ml-auto text-xs">
          {t('admin.guestWifi.sales.total', 'bKash paid in this list: {amount}', {
            amount: taka(paidTotal),
          })}
        </p>
      </div>
      {sales.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={sales.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => sales.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={sales.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestWifi.sales.search', 'Search phone, spot or TrxID...')}
          emptyTitle={t('admin.guestWifi.sales.empty', 'No sales')}
          emptyDescription={t(
            'admin.guestWifi.sales.emptyDesc',
            'Nothing matches these filters yet.',
          )}
        />
      )}
      <GuestUsageDrawer
        purchaseId={usageOf?.id ?? null}
        title={usageOf?.phone ?? undefined}
        onClose={() => setUsageOf(null)}
      />
    </div>
  );
}
