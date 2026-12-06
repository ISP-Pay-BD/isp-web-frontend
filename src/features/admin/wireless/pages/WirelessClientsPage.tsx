'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { useLocale } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { useWirelessClients } from '../hooks/useWireless';
import { signalTone, type WirelessClient } from '../types';

export function WirelessClientsPage() {
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  // Search is applied client-side by the table; the API filter stays empty.
  const clients = useWirelessClients({ siteId, search: '' });

  const columns = useMemo<LegacyColumnDef<WirelessClient, unknown>[]>(
    () => [
      {
        accessorKey: 'macAddress',
        header: t('admin.wireless.clients.colMac', 'Device (MAC)'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">{row.original.macAddress}</span>
        ),
      },
      {
        accessorKey: 'apName',
        header: t('admin.wireless.clients.colAp', 'Access point'),
        cell: ({ row }) => <span className="text-xs">{row.original.apName ?? '—'}</span>,
      },
      {
        accessorKey: 'ssid',
        header: 'SSID',
        cell: ({ row }) => <span className="text-xs">{row.original.ssid ?? '—'}</span>,
      },
      {
        accessorKey: 'signalDbm',
        header: t('admin.wireless.clients.colSignal', 'Signal'),
        cell: ({ row }) =>
          row.original.signalDbm === null ? (
            '—'
          ) : (
            <Badge variant="outline" tone={signalTone(row.original.signalDbm)}>
              {row.original.signalDbm} dBm
            </Badge>
          ),
      },
      {
        accessorKey: 'txRate',
        header: t('admin.wireless.clients.colRate', 'Link rate'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.txRate ?? '—'} / {row.original.rxRate ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'bytesOut',
        header: t('admin.wireless.clients.colTraffic', 'Down / up'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {formatBytes(row.original.bytesOut)} / {formatBytes(row.original.bytesIn)}
          </span>
        ),
      },
      {
        accessorKey: 'uptime',
        header: t('admin.wireless.clients.colUptime', 'Connected for'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.uptime ?? '—'}</span>,
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.clients.title', 'Wi-Fi clients')}
        subtitle={t(
          'admin.wireless.clients.subtitle',
          'Devices connected right now, refreshed every 30 seconds. Weak signal (below −75 dBm) is shown in red.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'Clients' },
        ]}
      />
      <WirelessNav />
      {clients.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={clients.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => clients.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={clients.data ?? []}
          isLoading={clients.isLoading}
          getRowId={(r) => `${r.siteId}-${r.macAddress}`}
          searchPlaceholder={t('admin.wireless.clients.search', 'Search MAC or SSID...')}
          emptyTitle={t('admin.wireless.clients.empty', 'Nobody connected right now')}
          emptyDescription={t(
            'admin.wireless.clients.emptyDesc',
            'Clients show up after the next controller check.',
          )}
          toolbarActions={<SiteSelect value={siteId} onChange={setSiteId} />}
        />
      )}
    </div>
  );
}
