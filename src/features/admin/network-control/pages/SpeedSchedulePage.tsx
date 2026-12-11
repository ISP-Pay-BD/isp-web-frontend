'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocale } from '@/i18n/locale-context';
import { useGuestSpots } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { NetworkControlNav } from '../components/NetworkControlNav';
import { WeekGrid } from '../components/WeekGrid';
import { ALL, WindowFormDialog, windowToForm } from '../components/WindowFormDialog';
import { useSpeedNow, useSpeedWindows } from '../hooks/useNetworkControl';
import type { WindowFormValues } from '../schemas/network-control.schema';
import { mbps, type Day, type SpeedWindow } from '../types';
import { Can, useCan } from '@/lib/permissions';

export function SpeedSchedulePage() {
  const { t } = useLocale();
  const windows = useSpeedWindows();
  const now = useSpeedNow();
  const spots = useGuestSpots();
  const [scope, setScope] = useState<string>(ALL);
  const [editing, setEditing] = useState<SpeedWindow | null>(null);
  const [initial, setInitial] = useState<WindowFormValues>(() => windowToForm(null));
  const [open, setOpen] = useState(false);

  const spotList = useMemo(
    () =>
      (spots.data ?? [])
        .filter((s) => s.status !== 'disabled')
        .map((s) => ({ id: s.id, name: s.name })),
    [spots.data],
  );
  // The grid shows what one spot gets: its own windows over the defaults.
  const shown = useMemo(
    () =>
      (windows.data ?? []).filter(
        (w) => w.spotId === null || (scope !== ALL && String(w.spotId) === scope),
      ),
    [windows.data, scope],
  );

  const can = useCan();

  const add = (day?: Day, hour?: number) => {
    if (!can('NetworkControl.Edit')) return;
    setEditing(null);
    setInitial(windowToForm(null, { spotId: scope, day, hour }));
    setOpen(true);
  };
  const edit = (w: SpeedWindow) => {
    if (!can('NetworkControl.Edit')) return;
    setEditing(w);
    setInitial(windowToForm(w));
    setOpen(true);
  };

  const scopeItems = [
    { value: ALL, label: t('admin.networkControl.speed.allSpotsDefault', 'All spots (default)') },
    ...spotList.map((s) => ({ value: String(s.id), label: s.name })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkControl.speed.title', 'Guest speed schedule')}
        subtitle={t(
          'admin.networkControl.speed.subtitle',
          'Give guests a different speed at set hours, e.g. faster from midnight to 6 AM. Running sessions switch at each boundary.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          {
            label: t('admin.networkControl.title', 'Network control'),
            url: '/admin/network-control',
          },
          { label: t('admin.networkControl.nav.speed', 'Guest speed') },
        ]}
        actions={
          <Can code="NetworkControl.Edit">
            <Button onClick={() => add()}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.networkControl.speed.add', 'Add window')}
            </Button>
          </Can>
        }
      />
      <NetworkControlNav />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-sm">
            {t('admin.networkControl.speed.week', 'Weekly schedule')}
          </CardTitle>
          <div className="w-64">
            <Select
              value={scope}
              onValueChange={(x) => x && setScope(String(x))}
              items={scopeItems}
            >
              <SelectTrigger aria-label={t('admin.networkControl.speed.appliesTo', 'Applies to')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {scopeItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {windows.isError ? (
            <EmptyState
              variant="error"
              title={t('admin.networkControl.loadFailed', 'Could not load network control')}
              description={windows.error?.message}
              actionLabel={t('common.retry', 'Retry')}
              onAction={() => windows.refetch()}
            />
          ) : windows.isLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <WeekGrid windows={shown} onPick={add} onEdit={edit} />
          )}
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.networkControl.speed.gridHint',
              'Click an empty hour to add a window there, or a coloured hour to edit it. Times are Bangladesh time.',
            )}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            {t('admin.networkControl.speed.now', 'Guest speed right now')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {now.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (now.data ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t('admin.networkControl.speed.noSpots', 'No guest Wi-Fi spots yet.')}
            </p>
          ) : (
            <ul className="divide-y">
              {(now.data ?? []).map((s) => (
                <li key={s.spotId} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="font-medium">{s.spotName}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs">
                      ↓{mbps(s.downKbps)} ↑{mbps(s.upKbps)}
                    </span>
                    <Badge variant="outline" tone={s.windowId ? 'info' : 'neutral'}>
                      {s.windowId
                        ? t('admin.networkControl.speed.scheduled', 'Schedule')
                        : t('admin.networkControl.speed.default', 'Default')}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <WindowFormDialog
        open={open}
        onOpenChange={setOpen}
        window={editing}
        initial={initial}
        spots={spotList}
      />
    </div>
  );
}
