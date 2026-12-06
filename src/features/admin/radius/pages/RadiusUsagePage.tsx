'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { ArrowDown, ArrowUp, Clock, Download, Users } from 'lucide-react';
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
import { RadiusNav } from '../components/RadiusNav';
import { RadiusStat } from '../components/RadiusStat';
import { useRadiusUsage } from '../hooks/useRadius';
import { formatDuration, type TopUser } from '../types';

const UsageChart = dynamic(() => import('../components/UsageChart').then((m) => m.UsageChart), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

function ymd(offsetDays: number): string {
  return new Date(Date.now() - offsetDays * 86_400_000).toISOString().slice(0, 10);
}

export function RadiusUsagePage() {
  const { t } = useLocale();
  const [group, setGroup] = useState<'day' | 'month'>('day');
  const [from, setFrom] = useState(ymd(29));
  const [to, setTo] = useState(ymd(0));
  const usage = useRadiusUsage({ from, to, group });

  const totals = useMemo(() => {
    const b = usage.data?.buckets ?? [];
    return {
      down: b.reduce((s, x) => s + x.outputBytes, 0),
      up: b.reduce((s, x) => s + x.inputBytes, 0),
      seconds: b.reduce((s, x) => s + x.onlineSeconds, 0),
      peakUsers: b.reduce((m, x) => Math.max(m, x.users), 0),
    };
  }, [usage.data]);

  const pickGroup = (g: 'day' | 'month') => {
    setGroup(g);
    setFrom(ymd(g === 'month' ? 364 : 29));
    setTo(ymd(0));
  };

  const exportCsv = () => {
    const b = usage.data?.buckets ?? [];
    downloadCsv(
      `radius-usage-${from}-${to}.csv`,
      ['period', 'sessions', 'users', 'download_bytes', 'upload_bytes', 'online_seconds'],
      b.map((x) => [x.bucket, x.sessions, x.users, x.outputBytes, x.inputBytes, x.onlineSeconds]),
    );
  };

  const columns = useMemo<LegacyColumnDef<TopUser, unknown>[]>(
    () => [
      {
        accessorKey: 'username',
        header: t('admin.radius.usage.colUser', 'User'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-primary font-mono text-xs font-semibold">{row.original.username}</p>
            {row.original.customerId ? (
              <Link
                href={`/admin/customers/${row.original.customerId}`}
                className="text-muted-foreground text-xs hover:underline"
              >
                {row.original.customerName ?? `#${row.original.customerId}`}
              </Link>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'sessions',
        header: t('admin.radius.usage.colSessions', 'Sessions'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">{formatCount(row.original.sessions)}</span>
        ),
      },
      {
        accessorKey: 'outputBytes',
        header: t('admin.radius.usage.download', 'Download'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">{formatBytes(row.original.outputBytes)}</span>
        ),
      },
      {
        accessorKey: 'inputBytes',
        header: t('admin.radius.usage.upload', 'Upload'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">{formatBytes(row.original.inputBytes)}</span>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.radius.usage.title', 'Usage reports')}
        subtitle={t(
          'admin.radius.usage.subtitle',
          'Daily or monthly traffic from RADIUS accounting, and who used the most.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'RADIUS', url: '/admin/radius' },
          { label: 'Usage' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={!usage.data?.buckets.length}
          >
            <Download className="mr-1.5 h-4 w-4" />
            {t('admin.radius.usage.export', 'Export CSV')}
          </Button>
        }
      />
      <RadiusNav />

      <div className="flex flex-wrap items-end gap-3">
        <div className="bg-muted/60 flex gap-1 rounded-lg p-1">
          <Button
            size="sm"
            variant={group === 'day' ? 'default' : 'ghost'}
            onClick={() => pickGroup('day')}
          >
            {t('admin.radius.usage.daily', 'Daily')}
          </Button>
          <Button
            size="sm"
            variant={group === 'month' ? 'default' : 'ghost'}
            onClick={() => pickGroup('month')}
          >
            {t('admin.radius.usage.monthly', 'Monthly')}
          </Button>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="usage-from">{t('admin.radius.from', 'From')}</Label>
          <Input
            id="usage-from"
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="usage-to">{t('admin.radius.to', 'To')}</Label>
          <Input
            id="usage-to"
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>

      {usage.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
          description={usage.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => usage.refetch()}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <RadiusStat
              label={t('admin.radius.usage.download', 'Download')}
              value={formatBytes(totals.down)}
              icon={ArrowDown}
              tone="text-emerald-500"
            />
            <RadiusStat
              label={t('admin.radius.usage.upload', 'Upload')}
              value={formatBytes(totals.up)}
              icon={ArrowUp}
              tone="text-sky-500"
            />
            <RadiusStat
              label={t('admin.radius.usage.onlineTime', 'Online time')}
              value={formatDuration(totals.seconds)}
              icon={Clock}
            />
            <RadiusStat
              label={t('admin.radius.usage.peakUsers', 'Most users in a period')}
              value={formatCount(totals.peakUsers)}
              icon={Users}
            />
          </div>

          <div className="border-border/60 bg-card/60 h-80 rounded-xl border p-4 shadow-sm backdrop-blur-sm">
            {usage.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : usage.data?.buckets.length ? (
              <UsageChart data={usage.data.buckets} />
            ) : (
              <EmptyState
                title={t('admin.radius.usage.empty', 'No traffic in this range')}
                description={t(
                  'admin.radius.usage.emptyDesc',
                  'Usage appears once routers send RADIUS accounting.',
                )}
              />
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-foreground text-sm font-semibold">
              {t('admin.radius.usage.topTitle', 'Top 20 users')}
            </h2>
            <DataTable
              columns={columns}
              data={usage.data?.topUsers ?? []}
              isLoading={usage.isLoading}
              getRowId={(r) => r.username}
              searchKey="username"
              searchPlaceholder={t('admin.radius.usage.search', 'Search user...')}
              emptyTitle={t('admin.radius.usage.empty', 'No traffic in this range')}
            />
          </div>
        </>
      )}
    </div>
  );
}
