'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { LineChart } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { WatchNav } from '../components/WatchNav';
import { UsagePanel } from '../components/UsagePanel';
import { useTopTalkers, type UsageTarget } from '../hooks/useNetworkWatch';
import { formatBps } from '../utils';
import type { TopTalker } from '../types';

const WINDOWS = ['5', '15', '60'] as const;

export function UsagePage() {
  const { t } = useLocale();
  const [minutes, setMinutes] = useState<string>('15');
  const top = useTopTalkers(Number(minutes));
  const [selected, setSelected] = useState<{ target: UsageTarget; name: string } | null>(null);

  const columns = useMemo<LegacyColumnDef<TopTalker, unknown>[]>(
    () => [
      {
        accessorKey: 'label',
        header: t('admin.networkWatch.top.colWho', 'Who'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-medium">{row.original.label ?? row.original.username}</p>
            <p className="text-muted-foreground font-mono">
              {row.original.username}
              {row.original.spotName ? ` · ${row.original.spotName}` : ''}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'bps',
        header: t('admin.networkWatch.top.colRate', 'Average rate'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{formatBps(row.original.bps)}</span>
        ),
      },
      {
        accessorKey: 'bytesOut',
        header: t('admin.networkWatch.usage.download', 'Download'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{formatBytes(row.original.bytesOut)}</span>
        ),
      },
      {
        accessorKey: 'bytesIn',
        header: t('admin.networkWatch.usage.upload', 'Upload'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{formatBytes(row.original.bytesIn)}</span>
        ),
      },
      {
        accessorKey: 'online',
        header: t('admin.networkWatch.top.colOnline', 'Session'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.online ? 'success' : 'neutral'}>
            {row.original.online
              ? t('admin.networkWatch.usage.online', 'Online')
              : t('admin.networkWatch.usage.offline', 'Offline')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => {
          const r = row.original;
          const target: UsageTarget | null =
            r.purchaseId != null
              ? { purchaseId: r.purchaseId }
              : r.customerId != null
                ? { customerId: r.customerId }
                : null;
          return target ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelected({ target, name: r.label ?? r.username })}
            >
              <LineChart className="mr-1 h-3.5 w-3.5" />
              {t('admin.networkWatch.top.graph', 'Graph')}
            </Button>
          ) : null;
        },
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.usage.title', 'Live usage')}
        subtitle={t(
          'admin.networkWatch.usage.subtitle',
          'Who is using the most data right now, and a live graph for any guest or customer.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch', url: '/admin/network-watch' },
          { label: 'Live usage' },
        ]}
      />
      <WatchNav />
      {selected ? (
        <section className="border-border/70 bg-card space-y-3 rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">{selected.name}</h2>
            <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
              {t('admin.networkWatch.top.close', 'Close graph')}
            </Button>
          </div>
          <UsagePanel target={selected.target} />
        </section>
      ) : null}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-sm font-semibold">{t('admin.networkWatch.top.title', 'Top talkers')}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="nw-top-window">{t('admin.networkWatch.top.window', 'Last')}</Label>
            <Select
              value={minutes}
              onValueChange={(x) => setMinutes(x ? String(x) : '15')}
              items={WINDOWS.map((m) => ({
                value: m,
                label: t('admin.networkWatch.usage.minutes', '{n} min', { n: m }),
              }))}
            >
              <SelectTrigger id="nw-top-window" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WINDOWS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {t('admin.networkWatch.usage.minutes', '{n} min', { n: m })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {top.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.networkWatch.usage.loadFailed', 'Could not load usage')}
            description={top.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => top.refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            data={top.data ?? []}
            isLoading={top.isLoading}
            getRowId={(r) => r.username}
            searchPlaceholder={t('admin.networkWatch.top.search', 'Search phone, name or login...')}
            emptyTitle={t('admin.networkWatch.top.empty', 'No traffic yet')}
            emptyDescription={t(
              'admin.networkWatch.top.emptyDesc',
              'Usage appears after the routers send their next RADIUS interim update.',
            )}
          />
        )}
      </section>
    </div>
  );
}
