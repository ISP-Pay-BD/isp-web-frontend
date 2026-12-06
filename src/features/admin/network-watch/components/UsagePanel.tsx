'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { useUsageSeries, type UsageTarget } from '../hooks/useNetworkWatch';
import { toChartPoints } from '../utils';

const UsageAreaChart = dynamic(() => import('./UsageAreaChart').then((m) => m.UsageAreaChart), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

const WINDOWS = [15, 60, 360, 1440] as const;

/** Live usage graph for one guest pass or customer; refreshes every 30 s. */
export function UsagePanel({ target }: { target: UsageTarget }) {
  const { t } = useLocale();
  const [minutes, setMinutes] = useState<number>(60);
  const series = useUsageSeries(target, minutes);
  const data = useMemo(() => toChartPoints(series.data?.points ?? []), [series.data]);
  const s = series.data;

  const windowLabel = (m: number) =>
    m < 60
      ? t('admin.networkWatch.usage.minutes', '{n} min', { n: String(m) })
      : t('admin.networkWatch.usage.hours', '{n} h', { n: String(m / 60) });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {WINDOWS.map((m) => (
          <Button
            key={m}
            size="sm"
            variant={m === minutes ? 'default' : 'outline'}
            onClick={() => setMinutes(m)}
            aria-pressed={m === minutes}
          >
            {windowLabel(m)}
          </Button>
        ))}
        {s ? (
          <Badge variant="outline" tone={s.online ? 'success' : 'neutral'} className="ml-auto">
            {s.online
              ? t('admin.networkWatch.usage.online', 'Online')
              : t('admin.networkWatch.usage.offline', 'Offline')}
          </Badge>
        ) : null}
      </div>
      {series.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkWatch.usage.loadFailed', 'Could not load usage')}
          description={series.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => series.refetch()}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border-border/70 rounded-lg border p-3">
              <p className="text-muted-foreground">{t('admin.networkWatch.usage.download', 'Download')}</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{formatBytes(s?.totalOut ?? 0)}</p>
            </div>
            <div className="border-border/70 rounded-lg border p-3">
              <p className="text-muted-foreground">{t('admin.networkWatch.usage.upload', 'Upload')}</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{formatBytes(s?.totalIn ?? 0)}</p>
            </div>
          </div>
          <div className="h-64" aria-label={t('admin.networkWatch.usage.chartLabel', 'Usage over time')}>
            {series.isLoading ? <Skeleton className="h-full w-full" /> : <UsageAreaChart data={data} />}
          </div>
          {s?.online ? (
            <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt>{t('admin.networkWatch.usage.ip', 'IP address')}</dt>
              <dd className="text-foreground font-mono">{s.ipAddress ?? '—'}</dd>
              <dt>{t('admin.networkWatch.usage.mac', 'Device MAC')}</dt>
              <dd className="text-foreground font-mono">{s.mac ?? '—'}</dd>
              <dt>{t('admin.networkWatch.usage.since', 'Session started')}</dt>
              <dd className="text-foreground">{when(s.sessionStartedAt)}</dd>
            </dl>
          ) : null}
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.networkWatch.usage.hint',
              'Built from RADIUS interim updates (about every 5 minutes). Refreshes every 30 seconds.',
            )}
          </p>
        </>
      )}
    </div>
  );
}
