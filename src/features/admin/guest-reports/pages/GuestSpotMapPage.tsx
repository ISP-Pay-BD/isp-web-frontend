'use client';

import { useMemo, useState } from 'react';
import { MapPinOff, X } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { GeoMap, type GeoMapMarker } from '@/components/shared/GeoMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { spotTone, type SpotStatus } from '@/features/admin/guest-wifi/types';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { ReportsNav } from '../components/ReportsNav';
import { useSpotMap } from '../hooks/useGuestReports';
import { locatedSpots, statusColor, STATUS_COLORS, taka, type MapSpot } from '../types';

const ALL = 'all';
const STATUSES: SpotStatus[] = ['active', 'pending', 'offline', 'disabled'];

export function GuestSpotMapPage() {
  const { t } = useLocale();
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const map = useSpotMap(status);
  const spots = useMemo(() => map.data ?? [], [map.data]);
  const located = useMemo(() => locatedSpots(spots), [spots]);
  const unlocated = spots.filter((s) => !located.some((l) => l.id === s.id));
  const byId = useMemo(() => new Map(spots.map((s) => [String(s.id), s])), [spots]);
  const current = selected ? (byId.get(selected) ?? null) : null;

  const statusLabel = (s: string) =>
    s === 'active'
      ? t('admin.guestReports.status.active', 'Online')
      : s === 'pending'
        ? t('admin.guestReports.status.pending', 'Not set up')
        : s === 'offline'
          ? t('admin.guestReports.status.offline', 'Offline')
          : t('admin.guestReports.status.disabled', 'Disabled');

  const markers = useMemo<GeoMapMarker[]>(
    () =>
      located.map((s) => ({
        id: String(s.id),
        latitude: s.latitude,
        longitude: s.longitude,
        color: statusColor(s.status),
        label: s.name,
      })),
    [located],
  );

  const counts = STATUSES.map((s) => ({ s, n: spots.filter((x) => x.status === s).length }));
  const guestsOnline = spots.reduce((a, s) => a + s.guestsOnline, 0);
  const sales = spots.reduce((a, s) => a + s.sales30dCents, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestReports.map.title', 'Spot map')}
        subtitle={t(
          'admin.guestReports.map.subtitle',
          'Where every guest spot is, whether it is online, and what it sold in the last 30 days.',
        )}
        breadcrumb={[
          { label: t('admin.guestReports.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          {
            label: t('admin.guestReports.crumb.guestWifi', 'Guest Wi-Fi'),
            url: '/admin/guest-wifi',
          },
          { label: t('admin.guestReports.nav.map', 'Spot map') },
        ]}
      />
      <GuestNav />
      <ReportsNav />
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="m-status">{t('admin.guestReports.map.status', 'Status')}</Label>
          <Select
            value={status || ALL}
            onValueChange={(x) => {
              setStatus(x && x !== ALL ? String(x) : '');
              setSelected(null);
            }}
            items={[
              { value: ALL, label: t('admin.guestReports.all', 'All') },
              ...STATUSES.map((s) => ({ value: s, label: statusLabel(s) })),
            ]}
          >
            <SelectTrigger id="m-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestReports.all', 'All')}</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {statusLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ul
          className="flex flex-wrap items-center gap-3 text-xs"
          aria-label={t('admin.guestReports.map.legend', 'Legend')}
        >
          {counts.map(({ s, n }) => (
            <li key={s} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[s] }}
              />
              {statusLabel(s)} <span className="text-muted-foreground tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground ml-auto text-xs">
          {t('admin.guestReports.map.totals', '{guests} guests online · {sales} sold in 30 days', {
            guests: guestsOnline,
            sales: taka(sales),
          })}
        </p>
      </div>

      {map.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestReports.loadFailed', 'Could not load the report')}
          description={map.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => map.refetch()}
        />
      ) : map.isLoading ? (
        <Skeleton className="h-[560px] w-full rounded-xl" />
      ) : (
        <div className="relative h-[560px] overflow-hidden rounded-xl">
          <GeoMap
            markers={markers}
            selectedId={selected}
            onSelect={(id) => setSelected(id)}
            height="100%"
            className="ring-border/40 absolute inset-0 ring-1"
            emptyMessage={t(
              'admin.guestReports.map.noCoords',
              'No spot has a location yet. Add latitude and longitude on the Spots page.',
            )}
          />
          {current ? (
            <SpotPopup spot={current} statusLabel={statusLabel} onClose={() => setSelected(null)} />
          ) : null}
        </div>
      )}

      {unlocated.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPinOff className="h-4 w-4" />
              {t('admin.guestReports.map.unlocated', 'Spots without a location ({count})', {
                count: unlocated.length,
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-border divide-y text-sm">
              {unlocated.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {s.name}{' '}
                    <span className="text-muted-foreground font-mono text-xs">{s.code}</span>
                  </span>
                  <Badge variant="outline" tone={spotTone(s.status)}>
                    {statusLabel(s.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function SpotPopup({
  spot,
  statusLabel,
  onClose,
}: {
  spot: MapSpot;
  statusLabel: (s: string) => string;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const rows: [string, string][] = [
    [t('admin.guestReports.map.owner', 'Owner'), spot.ownerName ?? '—'],
    [t('admin.guestReports.map.guestsOnline', 'Guests online'), String(spot.guestsOnline)],
    [t('admin.guestReports.map.sessionsOpen', 'Open sessions'), String(spot.sessionsOpen)],
    [t('admin.guestReports.map.passes30d', 'Passes, 30 days'), String(spot.passes30d)],
    [t('admin.guestReports.map.sales30d', 'Sales, 30 days'), taka(spot.sales30dCents)],
    [t('admin.guestReports.map.lastSeen', 'Last check-in'), when(spot.lastSeenAt)],
  ];
  return (
    <div
      role="dialog"
      aria-label={spot.name}
      className="bg-card/95 absolute top-3 left-3 z-[1000] w-72 rounded-xl border p-4 text-sm shadow-lg backdrop-blur"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{spot.name}</p>
          <p className="text-muted-foreground font-mono text-xs">{spot.code}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onClose}
          aria-label={t('admin.guestReports.close', 'Close')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <Badge variant="outline" tone={spotTone(spot.status)} className="mb-3">
        {statusLabel(spot.status)}
        {spot.status === 'active' && !spot.sharingEnabled
          ? ` · ${t('admin.guestReports.map.sharingOff', 'sharing off')}`
          : ''}
      </Badge>
      {spot.address ? <p className="text-muted-foreground mb-2 text-xs">{spot.address}</p> : null}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground text-xs">{k}</dt>
            <dd className="text-right font-mono text-xs tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
