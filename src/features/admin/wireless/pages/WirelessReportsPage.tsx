'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { ArrowDown, ArrowUp, Download, Smartphone, Users } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { downloadCsv, formatBytes } from '@/features/admin/hotspot/utils';
import { RadiusStat } from '@/features/admin/radius/components/RadiusStat';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { useWirelessUsage } from '../hooks/useWireless';
import type { ApUsage } from '../types';

// The RADIUS usage chart already draws stacked up/down bars per bucket.
const UsageChart = dynamic(
  () => import('@/features/admin/radius/components/UsageChart').then((m) => m.UsageChart),
  { ssr: false, loading: () => <Skeleton className="h-full w-full" /> },
);

function ymd(offsetDays: number): string {
  return new Date(Date.now() - offsetDays * 86_400_000).toISOString().slice(0, 10);
}

export function WirelessReportsPage() {
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  const [group, setGroup] = useState<'day' | 'month'>('day');
  const [from, setFrom] = useState(ymd(29));
  const [to, setTo] = useState(ymd(0));
  const usage = useWirelessUsage({ siteId, from, to, group });
  const points = usage.data?.points ?? [];

  const totals = useMemo(
    () => ({
      down: points.reduce((s, p) => s + p.bytesOut, 0),
      up: points.reduce((s, p) => s + p.bytesIn, 0),
      peak: points.reduce((m, p) => Math.max(m, p.peakClients), 0),
      unique: points.reduce((m, p) => Math.max(m, p.uniqueClients), 0),
    }),
    [points],
  );

  // Shape the points like the RADIUS buckets the chart expects.
  const chartData = useMemo(
    () =>
      points.map((p) => ({
        bucket: p.bucket,
        sessions: 0,
        users: p.uniqueClients,
        inputBytes: p.bytesIn,
        outputBytes: p.bytesOut,
        onlineSeconds: 0,
      })),
    [points],
  );

  const pickGroup = (g: 'day' | 'month') => {
    setGroup(g);
    setFrom(ymd(g === 'month' ? 364 : 29));
    setTo(ymd(0));
  };

  const exportCsv = () =>
    downloadCsv(
      `wireless-usage-${from}-${to}.csv`,
      ['period', 'download_bytes', 'upload_bytes', 'peak_clients', 'unique_clients'],
      points.map((p) => [p.bucket, p.bytesOut, p.bytesIn, p.peakClients, p.uniqueClients]),
    );

  const columns = useMemo<LegacyColumnDef<ApUsage, unknown>[]>(
    () => [
      {
        accessorKey: 'apName',
        header: t('admin.wireless.reports.colAp', 'Access point'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-sm font-medium">
            {row.original.apName ?? `#${row.original.apId}`}
          </span>
        ),
      },
      {
        accessorKey: 'bytesOut',
        header: t('admin.wireless.reports.colDown', 'Download'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{formatBytes(row.original.bytesOut)}</span>
        ),
      },
      {
        accessorKey: 'bytesIn',
        header: t('admin.wireless.reports.colUp', 'Upload'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{formatBytes(row.original.bytesIn)}</span>
        ),
      },
      {
        accessorKey: 'peakClients',
        header: t('admin.wireless.reports.colPeak', 'Peak clients'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{row.original.peakClients}</span>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.reports.title', 'Wireless reports')}
        subtitle={t(
          'admin.wireless.reports.subtitle',
          'Daily and monthly Wi-Fi traffic, busiest hour peaks and how many different devices connected.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'Reports' },
        ]}
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!points.length}>
            <Download className="mr-1.5 h-4 w-4" />
            {t('admin.wireless.reports.export', 'Export CSV')}
          </Button>
        }
      />
      <WirelessNav />

      <div className="border-border/60 bg-card/60 flex flex-wrap items-end gap-3 rounded-xl border p-4">
        <div className="bg-muted/60 flex gap-1 rounded-lg p-1">
          <Button
            size="sm"
            variant={group === 'day' ? 'default' : 'ghost'}
            onClick={() => pickGroup('day')}
          >
            {t('admin.wireless.reports.daily', 'Daily')}
          </Button>
          <Button
            size="sm"
            variant={group === 'month' ? 'default' : 'ghost'}
            onClick={() => pickGroup('month')}
          >
            {t('admin.wireless.reports.monthly', 'Monthly')}
          </Button>
        </div>
        <div className="space-y-1">
          <Label htmlFor="wr-from" className="text-xs">
            {t('admin.wireless.reports.from', 'From')}
          </Label>
          <Input
            id="wr-from"
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="wr-to" className="text-xs">
            {t('admin.wireless.reports.to', 'To')}
          </Label>
          <Input
            id="wr-to"
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
            className="h-9"
          />
        </div>
        <SiteSelect value={siteId} onChange={setSiteId} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <RadiusStat
          label={t('admin.wireless.reports.download', 'Download')}
          value={formatBytes(totals.down)}
          icon={ArrowDown}
        />
        <RadiusStat
          label={t('admin.wireless.reports.upload', 'Upload')}
          value={formatBytes(totals.up)}
          icon={ArrowUp}
        />
        <RadiusStat
          label={t('admin.wireless.reports.peak', 'Peak clients at once')}
          value={formatCount(totals.peak)}
          icon={Smartphone}
        />
        <RadiusStat
          label={t('admin.wireless.reports.unique', 'Most devices in a period')}
          value={formatCount(totals.unique)}
          icon={Users}
        />
      </div>

      {usage.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={usage.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => usage.refetch()}
        />
      ) : (
        <>
          <div className="border-border/60 bg-card/60 h-[320px] rounded-xl border p-4">
            {usage.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : points.length ? (
              <UsageChart data={chartData} />
            ) : (
              <EmptyState
                title={t('admin.wireless.reports.empty', 'No Wi-Fi traffic in this range')}
                description={t(
                  'admin.wireless.reports.emptyDesc',
                  'Traffic is counted from the first controller check.',
                )}
              />
            )}
          </div>
          <DataTable
            columns={columns}
            data={usage.data?.byAp ?? []}
            isLoading={usage.isLoading}
            getRowId={(r) => String(r.apId)}
            searchPlaceholder={t('admin.wireless.reports.search', 'Search AP...')}
            emptyTitle={t('admin.wireless.reports.byApEmpty', 'No per-AP traffic yet')}
          />
        </>
      )}
    </div>
  );
}
