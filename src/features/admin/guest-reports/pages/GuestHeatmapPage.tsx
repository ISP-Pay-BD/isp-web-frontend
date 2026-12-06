'use client';

import { useState } from 'react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { useGuestSpots } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { ReportsNav } from '../components/ReportsNav';
import { useHeatmap } from '../hooks/useGuestReports';
import { heatColor, hourRange, lastDays, peakCell, WEEKDAYS } from '../types';

const ALL = 'all';
type Metric = 'purchases' | 'sessions';

export function GuestHeatmapPage() {
  const { t } = useLocale();
  const spots = useGuestSpots();
  const [[from, to], setRange] = useState<[string, string]>(() => lastDays(30));
  const [spotId, setSpotId] = useState('');
  const [metric, setMetric] = useState<Metric>('purchases');
  const [hover, setHover] = useState<{ day: number; hour: number } | null>(null);
  const heat = useHeatmap({ from, to, spotId: spotId ? Number(spotId) : undefined });

  const dayLabel = (d: number) =>
    t(`admin.guestReports.day.${WEEKDAYS[d].toLowerCase()}`, WEEKDAYS[d]);
  const grid = heat.data ? heat.data[metric] : null;
  const max = heat.data
    ? metric === 'purchases'
      ? heat.data.maxPurchases
      : heat.data.maxSessions
    : 0;
  const total = heat.data
    ? metric === 'purchases'
      ? heat.data.totalPurchases
      : heat.data.totalSessions
    : 0;
  const peak = grid ? peakCell(grid) : null;
  const metricLabel =
    metric === 'purchases'
      ? t('admin.guestReports.heatmap.purchases', 'Passes started')
      : t('admin.guestReports.heatmap.sessions', 'Sessions');

  const cellText = (day: number, hour: number, value: number) =>
    t('admin.guestReports.heatmap.cell', '{day} {hours}: {count}', {
      day: dayLabel(day),
      hours: hourRange(hour),
      count: value,
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestReports.heatmap.title', 'Busy hours')}
        subtitle={t(
          'admin.guestReports.heatmap.subtitle',
          'When guests buy passes and connect, by weekday and hour (Dhaka time).',
        )}
        breadcrumb={[
          { label: t('admin.guestReports.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          {
            label: t('admin.guestReports.crumb.guestWifi', 'Guest Wi-Fi'),
            url: '/admin/guest-wifi',
          },
          { label: t('admin.guestReports.nav.heatmap', 'Busy hours') },
        ]}
      />
      <GuestNav />
      <ReportsNav />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="h-from">{t('admin.guestReports.from', 'From')}</Label>
          <Input
            id="h-from"
            type="date"
            className="w-40"
            value={from}
            max={to}
            onChange={(e) => setRange([e.target.value, to])}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="h-to">{t('admin.guestReports.to', 'To')}</Label>
          <Input
            id="h-to"
            type="date"
            className="w-40"
            value={to}
            min={from}
            onChange={(e) => setRange([from, e.target.value])}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="h-spot">{t('admin.guestReports.spot', 'Spot')}</Label>
          <Select
            value={spotId || ALL}
            onValueChange={(x) => setSpotId(x && x !== ALL ? String(x) : '')}
            items={[
              { value: ALL, label: t('admin.guestReports.allSpots', 'All spots') },
              ...(spots.data ?? []).map((s) => ({ value: String(s.id), label: s.name })),
            ]}
          >
            <SelectTrigger id="h-spot" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestReports.allSpots', 'All spots')}</SelectItem>
              {(spots.data ?? []).map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div
          className="flex gap-1"
          role="group"
          aria-label={t('admin.guestReports.heatmap.metric', 'Count')}
        >
          {(['purchases', 'sessions'] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={metric === m ? 'default' : 'outline'}
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
            >
              {m === 'purchases'
                ? t('admin.guestReports.heatmap.purchases', 'Passes started')
                : t('admin.guestReports.heatmap.sessions', 'Sessions')}
            </Button>
          ))}
        </div>
      </div>

      {heat.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestReports.loadFailed', 'Could not load the report')}
          description={heat.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => heat.refetch()}
        />
      ) : heat.isLoading || !grid ? (
        <Skeleton className="h-80 w-full rounded-xl" />
      ) : total === 0 ? (
        <EmptyState
          title={t('admin.guestReports.heatmap.empty', 'No activity in this range')}
          description={t(
            'admin.guestReports.heatmap.emptyDesc',
            'Pick a longer range or another spot.',
          )}
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <p>
                {t('admin.guestReports.heatmap.summary', '{metric}: {total} in total', {
                  metric: metricLabel,
                  total,
                })}
                {peak ? (
                  <span className="text-muted-foreground">
                    {' · '}
                    {t('admin.guestReports.heatmap.peak', 'busiest {day} {hours}', {
                      day: dayLabel(peak.day),
                      hours: hourRange(peak.hour),
                    })}
                  </span>
                ) : null}
              </p>
              <p className="text-muted-foreground min-h-5 text-xs" aria-live="polite">
                {hover ? cellText(hover.day, hover.hour, grid[hover.day]?.[hover.hour] ?? 0) : ''}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-separate border-spacing-0.5 text-xs">
                <caption className="sr-only">{metricLabel}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-10" />
                    {Array.from({ length: 24 }, (_, h) => (
                      <th
                        key={h}
                        scope="col"
                        className="text-muted-foreground font-normal tabular-nums"
                      >
                        {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row, day) => (
                    <tr key={day}>
                      <th scope="row" className="text-muted-foreground pr-2 text-left font-normal">
                        {dayLabel(day)}
                      </th>
                      {row.map((value, hour) => (
                        <td
                          key={hour}
                          title={cellText(day, hour, value)}
                          aria-label={cellText(day, hour, value)}
                          tabIndex={0}
                          onMouseEnter={() => setHover({ day, hour })}
                          onFocus={() => setHover({ day, hour })}
                          onMouseLeave={() => setHover(null)}
                          onBlur={() => setHover(null)}
                          className={cn(
                            'border-border/40 focus-visible:ring-primary h-7 rounded-[3px] border text-center tabular-nums outline-none focus-visible:ring-2',
                            value / (max || 1) > 0.6
                              ? 'text-white'
                              : 'hover:text-foreground text-transparent',
                          )}
                          style={{ backgroundColor: heatColor(value, max) }}
                        >
                          {value || ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                {t('admin.guestReports.heatmap.less', 'Less')}
              </span>
              {[0.05, 0.25, 0.5, 0.75, 1].map((k) => (
                <span
                  key={k}
                  className="border-border/40 h-3 w-6 rounded-sm border"
                  style={{ backgroundColor: heatColor(k * (max || 1), max || 1) }}
                />
              ))}
              <span className="text-muted-foreground">
                {t('admin.guestReports.heatmap.more', 'More ({max})', { max })}
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
