'use client';

import { useMemo, useState } from 'react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { GeoMap, type GeoMapMarker } from '@/components/shared/GeoMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { useAccessPoints } from '../hooks/useWireless';
import type { AccessPoint } from '../types';

const COLORS = { up: '#10b981', down: '#f43f5e', unknown: '#94a3b8' } as const;

export function WirelessMapPage() {
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  const [env, setEnv] = useState<'all' | 'indoor' | 'outdoor'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const aps = useAccessPoints(siteId);

  const placed = useMemo(
    () =>
      (aps.data ?? []).filter(
        (a) =>
          a.latitude !== null && a.longitude !== null && (env === 'all' || a.environment === env),
      ),
    [aps.data, env],
  );
  const unplaced =
    (aps.data ?? []).length - (aps.data ?? []).filter((a) => a.latitude !== null).length;

  const markers = useMemo<GeoMapMarker[]>(
    () =>
      placed.map((a) => ({
        id: String(a.id),
        latitude: a.latitude as number,
        longitude: a.longitude as number,
        color: COLORS[a.status],
        label: `${a.name} · ${a.clients}`,
      })),
    [placed],
  );
  const current: AccessPoint | undefined = placed.find((a) => String(a.id) === selected);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.map.title', 'Coverage map')}
        subtitle={t(
          'admin.wireless.map.subtitle',
          'Indoor and outdoor access points on the map: green is up, red is down, grey never seen.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'Map' },
        ]}
      />
      <WirelessNav />
      <div className="flex flex-wrap items-center gap-3">
        <SiteSelect value={siteId} onChange={setSiteId} />
        <div className="bg-muted/60 flex gap-1 rounded-lg p-1">
          {(
            [
              ['all', t('admin.wireless.map.all', 'All')],
              ['indoor', t('admin.wireless.indoor', 'Indoor')],
              ['outdoor', t('admin.wireless.outdoor', 'Outdoor')],
            ] as const
          ).map(([v, label]) => (
            <Button
              key={v}
              size="sm"
              variant={env === v ? 'default' : 'ghost'}
              onClick={() => setEnv(v)}
            >
              {label}
            </Button>
          ))}
        </div>
        {unplaced > 0 ? (
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.wireless.map.unplaced',
              '{n} APs have no location yet. Edit them on the Access points page.',
              {
                n: unplaced,
              },
            )}
          </p>
        ) : null}
      </div>

      {aps.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={aps.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => aps.refetch()}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <GeoMap
            markers={markers}
            selectedId={selected}
            onSelect={setSelected}
            height={520}
            emptyMessage={t('admin.wireless.map.empty', 'No access point has a location yet')}
          />
          <div className="border-border/60 bg-card/60 rounded-xl border p-4 text-sm">
            {current ? (
              <div className="space-y-2">
                <p className="text-foreground font-semibold">{current.name}</p>
                <Badge
                  variant="outline"
                  tone={
                    current.status === 'up'
                      ? 'success'
                      : current.status === 'down'
                        ? 'danger'
                        : 'neutral'
                  }
                >
                  {current.status === 'up'
                    ? t('admin.wireless.aps.up', 'Up')
                    : current.status === 'down'
                      ? t('admin.wireless.aps.down', 'Down')
                      : t('admin.wireless.aps.unknown', 'Never seen')}
                </Badge>
                <dl className="text-muted-foreground space-y-1 text-xs">
                  <div>{current.siteName}</div>
                  <div>
                    {current.environment === 'outdoor'
                      ? t('admin.wireless.outdoor', 'Outdoor')
                      : t('admin.wireless.indoor', 'Indoor')}
                  </div>
                  <div>
                    {t('admin.wireless.map.clients', '{n} clients', { n: current.clients })}
                  </div>
                  <div className="font-mono">{current.channel ?? ''}</div>
                </dl>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                {t('admin.wireless.map.pick', 'Pick an access point on the map to see it here.')}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
