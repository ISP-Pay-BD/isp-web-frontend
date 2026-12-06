'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useLocale } from '@/i18n/locale-context';
import { NetworkControlNav } from '../components/NetworkControlNav';
import { useDayLabel } from '../components/DayPicker';
import { useParentalAdmin } from '../hooks/useNetworkControl';
import { fmtUtc, type ParentalDevice } from '../types';

/** Read-only view of home customers' parental control rules. */
export function ParentalAdminPage() {
  const { t } = useLocale();
  const dayLabel = useDayLabel();
  const [customer, setCustomer] = useState('');
  const customerId = /^\d+$/.test(customer.trim()) ? Number(customer.trim()) : undefined;
  const devices = useParentalAdmin(customerId);

  const columns = useMemo<LegacyColumnDef<ParentalDevice, unknown>[]>(
    () => [
      {
        accessorKey: 'customerName',
        header: t('admin.networkControl.parental.colCustomer', 'Customer'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-sm font-medium">
              {row.original.customerName ?? `#${row.original.customerId}`}
            </p>
            <p className="text-muted-foreground text-xs">#{row.original.customerId}</p>
          </div>
        ),
      },
      {
        accessorKey: 'label',
        header: t('admin.networkControl.parental.colDevice', 'Device'),
        cell: ({ row }) => (
          <div>
            <p className="text-sm">{row.original.label}</p>
            <p className="text-muted-foreground font-mono text-xs">{row.original.macAddress}</p>
          </div>
        ),
      },
      {
        id: 'rules',
        header: t('admin.networkControl.parental.colRules', 'Internet off'),
        cell: ({ row }) =>
          row.original.rules.length === 0 ? (
            <span className="text-muted-foreground text-xs">—</span>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {row.original.rules.map((r) => (
                <li key={r.id} className={r.enabled ? '' : 'text-muted-foreground line-through'}>
                  {r.days.map(dayLabel).join(', ')} · {r.from}–{r.to}
                </li>
              ))}
            </ul>
          ),
      },
      {
        id: 'state',
        header: t('admin.networkControl.parental.colState', 'Now'),
        cell: ({ row }) => (
          <div className="space-y-1">
            <Badge variant="outline" tone={row.original.blockedNow ? 'warning' : 'success'}>
              {row.original.paused
                ? t('admin.networkControl.parental.paused', 'Paused')
                : row.original.blockedNow
                  ? t('admin.networkControl.parental.offTime', 'Off-time')
                  : t('admin.networkControl.parental.online', 'Allowed')}
            </Badge>
            {row.original.paused && row.original.pausedUntil ? (
              <p className="text-muted-foreground text-xs">
                {t('admin.networkControl.parental.until', 'until {when}', {
                  when: fmtUtc(row.original.pausedUntil),
                })}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'spotName',
        header: t('admin.networkControl.parental.colRouter', 'Router'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.spotName ??
              t('admin.networkControl.parental.allRouters', 'All their routers')}
          </span>
        ),
      },
    ],
    [t, dayLabel],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkControl.parental.title', 'Parental control')}
        subtitle={t(
          'admin.networkControl.parental.subtitle',
          'Devices home customers limit from their portal. Their router applies the rules; this view is read-only.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          {
            label: t('admin.networkControl.title', 'Network control'),
            url: '/admin/network-control',
          },
          { label: t('admin.networkControl.nav.parental', 'Parental control') },
        ]}
      />
      <NetworkControlNav />
      <div className="max-w-xs">
        <Input
          inputMode="numeric"
          aria-label={t('admin.networkControl.parental.customerFilter', 'Customer ID')}
          placeholder={t('admin.networkControl.parental.customerFilter', 'Customer ID')}
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
        />
      </div>
      {devices.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkControl.loadFailed', 'Could not load network control')}
          description={devices.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => devices.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={devices.data ?? []}
          isLoading={devices.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.networkControl.parental.search', 'Search devices...')}
          emptyTitle={t('admin.networkControl.parental.empty', 'No parental control devices')}
          emptyDescription={t(
            'admin.networkControl.parental.emptyDesc',
            'Customers add devices from Parental control in their portal.',
          )}
        />
      )}
    </div>
  );
}
