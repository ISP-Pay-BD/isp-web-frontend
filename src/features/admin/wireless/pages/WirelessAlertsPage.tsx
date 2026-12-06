'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { MessageSquare } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { useWirelessAlerts } from '../hooks/useWireless';
import type { WirelessAlert } from '../types';

export function WirelessAlertsPage() {
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  const [openOnly, setOpenOnly] = useState(false);
  const alerts = useWirelessAlerts({ siteId, openOnly });

  const kindLabel = (k: string) => {
    if (k === 'ap_down')
      return { label: t('admin.wireless.alerts.down', 'AP down'), tone: 'danger' as const };
    if (k === 'ap_up')
      return { label: t('admin.wireless.alerts.up', 'AP back'), tone: 'success' as const };
    if (k === 'poll_failed')
      return {
        label: t('admin.wireless.alerts.pollFailed', 'Controller unreachable'),
        tone: 'warning' as const,
      };
    return { label: k, tone: 'neutral' as const };
  };

  const columns = useMemo<LegacyColumnDef<WirelessAlert, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.wireless.alerts.colTime', 'Time'),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {when(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'kind',
        header: t('admin.wireless.alerts.colKind', 'Alert'),
        enableHiding: false,
        cell: ({ row }) => {
          const k = kindLabel(row.original.kind);
          return (
            <Badge variant="outline" tone={k.tone}>
              {k.label}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'message',
        header: t('admin.wireless.alerts.colMessage', 'What happened'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.message}</p>
            <p className="text-muted-foreground">{row.original.siteName}</p>
          </div>
        ),
      },
      {
        accessorKey: 'resolvedAt',
        header: t('admin.wireless.alerts.colResolved', 'Resolved'),
        cell: ({ row }) =>
          row.original.kind === 'ap_up' ? (
            '—'
          ) : row.original.resolvedAt ? (
            <span className="text-muted-foreground font-mono text-xs">
              {when(row.original.resolvedAt)}
            </span>
          ) : (
            <Badge variant="outline" tone="warning">
              {t('admin.wireless.alerts.open', 'Open')}
            </Badge>
          ),
      },
      {
        accessorKey: 'notified',
        header: 'SMS',
        cell: ({ row }) =>
          row.original.notified ? (
            <MessageSquare
              className="h-4 w-4 text-emerald-500"
              aria-label={t('admin.wireless.alerts.smsSent', 'SMS sent')}
            />
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          ),
      },
    ],
    // kindLabel only depends on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.alerts.title', 'Wireless alerts')}
        subtitle={t(
          'admin.wireless.alerts.subtitle',
          'AP failures and recoveries. Each one is also sent by SMS when the site has an alert number.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'Alerts' },
        ]}
      />
      <WirelessNav />
      {alerts.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={alerts.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => alerts.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={alerts.data ?? []}
          isLoading={alerts.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.wireless.alerts.search', 'Search alerts...')}
          emptyTitle={t('admin.wireless.alerts.empty', 'No alerts')}
          emptyDescription={t(
            'admin.wireless.alerts.emptyDesc',
            'Every access point has stayed up.',
          )}
          toolbarActions={
            <div className="flex gap-2">
              <SiteSelect value={siteId} onChange={setSiteId} />
              <Button
                size="sm"
                variant={openOnly ? 'default' : 'outline'}
                onClick={() => setOpenOnly((v) => !v)}
              >
                {t('admin.wireless.alerts.openOnly', 'Open only')}
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
