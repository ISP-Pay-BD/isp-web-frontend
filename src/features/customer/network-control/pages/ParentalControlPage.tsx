'use client';

import { Can, useCan } from '@/lib/permissions';
import { useState } from 'react';
import { toast } from 'sonner';
import { Pause, Pencil, Play, Plus, ShieldCheck, Trash2, WifiOff } from 'lucide-react';
import { CustomerPageShell } from '@/features/customer/shared/components/CustomerPageShell';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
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
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { useDayLabel } from '@/features/admin/network-control/components/DayPicker';
import { SwitchRow } from '@/features/admin/network-control/components/Field';
import { fmtUtc, type ParentalDevice } from '@/features/admin/network-control/types';
import { DeviceDialog } from '../components/DeviceDialog';
import {
  useDeleteDevice,
  useParental,
  usePauseDevice,
  useSaveParentalSettings,
} from '../hooks/useParental';

const NONE = 'none';
const PAUSES = [30, 60, 120] as const;

export function ParentalControlPage() {
  const { t } = useLocale();
  const dayLabel = useDayLabel();
  const data = useParental();
  const pause = usePauseDevice();
  const remove = useDeleteDevice();
  const settings = useSaveParentalSettings();
  const canManage = useCan()('Portal.Parental.Manage');
  const [editing, setEditing] = useState<ParentalDevice | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<ParentalDevice | null>(null);

  const o = data.data;
  const noRouter = o && o.routers.length === 0;

  const saveSettings = (safeSearch: boolean, dnsProfileId: number | null) =>
    settings.mutate(
      { safeSearch, dnsProfileId },
      {
        onSuccess: () =>
          toast.success(t('customer.parental.settingsSaved', 'Filter settings saved')),
        onError: (error) => handleApiError(error),
      },
    );

  const doPause = (d: ParentalDevice, minutes: number | null) =>
    pause.mutate(
      { id: d.id, minutes },
      {
        onSuccess: () =>
          toast.success(
            t('customer.parental.pausedToast', 'Internet paused for {name}', { name: d.label }),
          ),
        onError: (error) => handleApiError(error),
      },
    );

  const profileItems = [
    { value: NONE, label: t('customer.parental.noProfile', 'Normal (no extra filter)') },
    ...(o?.profiles ?? []).map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <CustomerPageShell
      title={t('customer.parental.title', 'Parental control')}
      subtitle={t(
        'customer.parental.subtitle',
        "Turn the internet off on your children's devices at night or on school days, pause it now, and keep searches safe.",
      )}
      breadcrumbs={[
        { label: t('customer.common.crumb', 'Customer'), href: '/customer/dashboard' },
        { label: t('customer.parental.title', 'Parental control') },
      ]}
      actions={
        <Can code="Portal.Parental.Manage">
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            disabled={!o}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            {t('customer.parental.add', 'Add a device')}
          </Button>
        </Can>
      }
    >
      {data.isError ? (
        <EmptyState
          variant="error"
          title={t('customer.parental.loadFailed', 'Could not load parental control')}
          description={data.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => data.refetch()}
        />
      ) : data.isLoading || !o ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {noRouter ? (
            <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                {t(
                  'customer.parental.noRouter',
                  'Your router is not managed by us yet, so these rules are saved but not applied. Ask support to connect your router.',
                )}
              </p>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4" />
                {t('customer.parental.filterTitle', 'Safe browsing for the whole home')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SwitchRow
                id="pc-safe"
                label={t('customer.parental.safeSearch', 'Safe search')}
                hint={t(
                  'customer.parental.safeSearchHint',
                  'Google, YouTube and Bing hide adult results.',
                )}
                checked={o.settings.safeSearch}
                disabled={!canManage}
                onChange={(x) => saveSettings(x, o.settings.dnsProfileId)}
              />
              {o.profiles.length > 0 ? (
                <div className="space-y-1.5">
                  <label htmlFor="pc-profile" className="text-sm font-medium">
                    {t('customer.parental.profile', 'Family filter')}
                  </label>
                  <Select
                    value={o.settings.dnsProfileId ? String(o.settings.dnsProfileId) : NONE}
                    items={profileItems}
                    disabled={settings.isPending || !canManage}
                    onValueChange={(x) =>
                      x && saveSettings(o.settings.safeSearch, x === NONE ? null : Number(x))
                    }
                  >
                    <SelectTrigger id="pc-profile">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {profileItems.map((i) => (
                        <SelectItem key={i.value} value={i.value}>
                          {i.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {o.devices.length === 0 ? (
            <EmptyState
              title={t('customer.parental.empty', 'No devices yet')}
              description={t(
                'customer.parental.emptyDesc',
                'Add a phone, tablet or TV to set when its internet turns off.',
              )}
              actionLabel={canManage ? t('customer.parental.add', 'Add a device') : undefined}
              onAction={() => {
                setEditing(null);
                setOpen(true);
              }}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {o.devices.map((d) => (
                <Card key={d.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{d.label}</CardTitle>
                      <p className="text-muted-foreground font-mono text-xs">{d.macAddress}</p>
                    </div>
                    <Badge variant="outline" tone={d.blockedNow ? 'warning' : 'success'}>
                      {d.paused
                        ? t('customer.parental.paused', 'Paused')
                        : d.blockedNow
                          ? t('customer.parental.offNow', 'Off now')
                          : t('customer.parental.onNow', 'Online allowed')}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {d.paused && d.pausedUntil ? (
                      <p className="text-xs">
                        {t('customer.parental.pausedUntil', 'Paused until {when}', {
                          when: fmtUtc(d.pausedUntil),
                        })}
                      </p>
                    ) : null}
                    {d.rules.length ? (
                      <ul className="space-y-1 text-sm">
                        {d.rules.map((r) => (
                          <li key={r.id} className="flex flex-wrap gap-x-2">
                            <span className="font-mono">
                              {r.from}–{r.to}
                            </span>
                            <span className="text-muted-foreground">
                              {r.days.map(dayLabel).join(', ')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground text-xs">
                        {t(
                          'customer.parental.noTimes',
                          'No off-times: the device is only limited when you pause it.',
                        )}
                      </p>
                    )}
                    <div className={canManage ? 'flex flex-wrap gap-2' : 'hidden'}>
                      {d.paused ? (
                        <Button
                          size="sm"
                          disabled={pause.isPending}
                          onClick={() =>
                            pause.mutate(
                              { id: d.id, resume: true },
                              {
                                onSuccess: () =>
                                  toast.success(
                                    t('customer.parental.resumedToast', 'Internet is back on'),
                                  ),
                                onError: (error) => handleApiError(error),
                              },
                            )
                          }
                        >
                          <Play className="mr-1.5 h-3.5 w-3.5" />
                          {t('customer.parental.resume', 'Resume')}
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pause.isPending}
                            onClick={() => doPause(d, null)}
                          >
                            <Pause className="mr-1.5 h-3.5 w-3.5" />
                            {t('customer.parental.pauseNow', 'Pause now')}
                          </Button>
                          {PAUSES.map((m) => (
                            <Button
                              key={m}
                              size="sm"
                              variant="ghost"
                              disabled={pause.isPending}
                              onClick={() => doPause(d, m)}
                            >
                              {m < 60
                                ? t('customer.parental.forMinutes', '{n} min', { n: m })
                                : t('customer.parental.forHours', '{n} h', { n: m / 60 })}
                            </Button>
                          ))}
                        </>
                      )}
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('common.edit', 'Edit')}
                        onClick={() => {
                          setEditing(d);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('common.delete', 'Delete')}
                        onClick={() => setDeleting(d)}
                      >
                        <Trash2 className="text-destructive h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <p className="text-muted-foreground text-xs">
            {t(
              'customer.parental.tzNote',
              'Times are Bangladesh time. Changes reach your router within a minute.',
            )}
          </p>
        </div>
      )}
      <DeviceDialog
        open={open}
        onOpenChange={setOpen}
        device={editing}
        known={(o?.knownDevices ?? []).filter(
          (k) =>
            !o?.devices.some((d) => d.macAddress === k.macAddress) ||
            k.macAddress === editing?.macAddress,
        )}
        routers={o?.routers ?? []}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(x) => !x && setDeleting(null)}
        title={t('customer.parental.deleteTitle', 'Remove this device?')}
        description={t(
          'customer.parental.deleteDesc',
          'Its off-times stop and its internet is no longer limited.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('customer.parental.deleted', 'Device removed')),
            onError: (error) => handleApiError(error),
          });
          setDeleting(null);
        }}
      />
    </CustomerPageShell>
  );
}
