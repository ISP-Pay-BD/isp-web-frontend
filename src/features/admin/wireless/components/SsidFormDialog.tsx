'use client';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { ssidSchema, type SsidFormValues } from '../schemas/wireless.schema';
import { useSaveSsid, useWirelessSites } from '../hooks/useWireless';
import { DAYS, hhmm, type Ssid } from '../types';

function toForm(s: Ssid | null, siteId?: number): SsidFormValues {
  return {
    siteId: s ? String(s.siteId) : siteId ? String(siteId) : '',
    ssid: s?.ssid ?? '',
    security: s?.security ?? 'wpa2',
    passphrase: '',
    band: s?.band ?? 'both',
    vlanId: s?.vlanId != null ? String(s.vlanId) : '',
    isGuest: s?.isGuest ?? false,
    hidden: s?.hidden ?? false,
    clientIsolation: s?.clientIsolation ?? false,
    maxClients: s?.maxClients != null ? String(s.maxClients) : '',
    rateLimit: s?.rateLimit ?? '',
    scheduleEnabled: s?.scheduleEnabled ?? false,
    scheduleDays: s?.scheduleDays ? s.scheduleDays.split(',').filter(Boolean) : [],
    scheduleFrom: hhmm(s?.scheduleFrom ?? null),
    scheduleTo: hhmm(s?.scheduleTo ?? null),
    enabled: s?.enabled ?? true,
  };
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2">
      <div>
        <Label htmlFor={id} className="text-sm">
          {label}
        </Label>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={(v) => onChange(Boolean(v))} />
    </div>
  );
}

export function SsidFormDialog({
  open,
  onOpenChange,
  ssid,
  defaultSiteId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ssid: Ssid | null;
  defaultSiteId?: number;
}) {
  const { t, te } = useLocale();
  const save = useSaveSsid();
  const sites = useWirelessSites();
  const editing = Boolean(ssid);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SsidFormValues>({
    resolver: zodResolver(ssidSchema(editing, ssid?.passphraseSet ?? false)),
    values: toForm(ssid, defaultSiteId),
  });
  const security = useWatch({ control, name: 'security' });
  const scheduled = useWatch({ control, name: 'scheduleEnabled' });

  const err = (key: keyof SsidFormValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const dayLabel: Record<string, string> = {
    mon: t('admin.wireless.days.mon', 'Mon'),
    tue: t('admin.wireless.days.tue', 'Tue'),
    wed: t('admin.wireless.days.wed', 'Wed'),
    thu: t('admin.wireless.days.thu', 'Thu'),
    fri: t('admin.wireless.days.fri', 'Fri'),
    sat: t('admin.wireless.days.sat', 'Sat'),
    sun: t('admin.wireless.days.sun', 'Sun'),
  };

  const onSubmit = async (values: SsidFormValues) => {
    try {
      await save.mutateAsync({ id: ssid?.id, values });
      toast.success(
        t(
          'admin.wireless.ssids.saved',
          'SSID saved. Press Apply on the site to send it to the APs.',
        ),
      );
      onOpenChange(false);
    } catch (e) {
      handleApiError(e, setError);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('admin.wireless.ssids.editTitle', 'Edit SSID')
              : t('admin.wireless.ssids.addTitle', 'Add SSID')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.wireless.ssids.formHint',
              'Every AP at the site broadcasts the SSIDs that are on. Use a guest SSID with its own VLAN for visitors.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ssid-site">{t('admin.wireless.fieldSite', 'Site *')}</Label>
              <Controller
                control={control}
                name="siteId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(String(v))}>
                    <SelectTrigger
                      id="ssid-site"
                      aria-invalid={Boolean(errors.siteId) || undefined}
                    >
                      <SelectValue placeholder={t('admin.wireless.pickSite', 'Pick a site')} />
                    </SelectTrigger>
                    <SelectContent>
                      {(sites.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {err('siteId')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ssid-name">
                {t('admin.wireless.ssids.fieldName', 'Network name (SSID) *')}
              </Label>
              <Input
                id="ssid-name"
                aria-invalid={Boolean(errors.ssid) || undefined}
                {...register('ssid')}
              />
              {err('ssid')}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ssid-sec">
                {t('admin.wireless.ssids.fieldSecurity', 'Security')}
              </Label>
              <Controller
                control={control}
                name="security"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="ssid-sec">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wpa2">WPA2</SelectItem>
                      <SelectItem value="wpa3">WPA2/WPA3</SelectItem>
                      <SelectItem value="open">
                        {t('admin.wireless.ssids.open', 'Open (no password)')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            {security !== 'open' ? (
              <div className="space-y-1.5">
                <Label htmlFor="ssid-pass">
                  {editing && ssid?.passphraseSet
                    ? t('admin.wireless.ssids.fieldPassEdit', 'New password (empty = keep)')
                    : t('admin.wireless.ssids.fieldPass', 'Password *')}
                </Label>
                <Input
                  id="ssid-pass"
                  autoComplete="new-password"
                  className="font-mono"
                  aria-invalid={Boolean(errors.passphrase) || undefined}
                  {...register('passphrase')}
                />
                {err('passphrase')}
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ssid-band">{t('admin.wireless.ssids.fieldBand', 'Band')}</Label>
              <Controller
                control={control}
                name="band"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="ssid-band">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="both">
                        {t('admin.wireless.ssids.bandBoth', '2.4 + 5 GHz')}
                      </SelectItem>
                      <SelectItem value="2ghz">2.4 GHz</SelectItem>
                      <SelectItem value="5ghz">5 GHz</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ssid-vlan">{t('admin.wireless.ssids.fieldVlan', 'VLAN')}</Label>
              <Input
                id="ssid-vlan"
                inputMode="numeric"
                className="font-mono"
                {...register('vlanId')}
              />
              {err('vlanId')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ssid-max">{t('admin.wireless.ssids.fieldMax', 'Max clients')}</Label>
              <Input
                id="ssid-max"
                inputMode="numeric"
                className="font-mono"
                {...register('maxClients')}
              />
              {err('maxClients')}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ssid-rate">
              {t('admin.wireless.ssids.fieldRate', 'Speed per client (up/down)')}
            </Label>
            <Input
              id="ssid-rate"
              className="font-mono"
              placeholder="2M/5M"
              {...register('rateLimit')}
            />
            {err('rateLimit')}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Controller
              control={control}
              name="isGuest"
              render={({ field }) => (
                <SwitchRow
                  id="ssid-guest"
                  label={t('admin.wireless.ssids.guest', 'Guest network')}
                  hint={t(
                    'admin.wireless.ssids.guestHint',
                    'Shown as guest Wi-Fi with a quick on/off.',
                  )}
                  checked={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="clientIsolation"
              render={({ field }) => (
                <SwitchRow
                  id="ssid-iso"
                  label={t('admin.wireless.ssids.isolation', 'Client isolation')}
                  hint={t('admin.wireless.ssids.isolationHint', 'Devices cannot see each other.')}
                  checked={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="hidden"
              render={({ field }) => (
                <SwitchRow
                  id="ssid-hidden"
                  label={t('admin.wireless.ssids.hidden', 'Hide the name')}
                  checked={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <SwitchRow
                  id="ssid-enabled"
                  label={t('admin.wireless.ssids.enabled', 'On')}
                  checked={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <Controller
              control={control}
              name="scheduleEnabled"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label htmlFor="ssid-sched">
                      {t('admin.wireless.ssids.schedule', 'Time-based access')}
                    </Label>
                    <p className="text-muted-foreground text-xs">
                      {t(
                        'admin.wireless.ssids.scheduleHint',
                        'Broadcast only on these days and hours (Dhaka time).',
                      )}
                    </p>
                  </div>
                  <Switch
                    id="ssid-sched"
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(Boolean(v))}
                  />
                </div>
              )}
            />
            {scheduled ? (
              <>
                <Controller
                  control={control}
                  name="scheduleDays"
                  render={({ field }) => (
                    <div
                      className="flex flex-wrap gap-1.5"
                      role="group"
                      aria-label={t('admin.wireless.ssids.days', 'Days')}
                    >
                      {DAYS.map((d) => {
                        const on = field.value.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              field.onChange(
                                on ? field.value.filter((x) => x !== d) : [...field.value, d],
                              )
                            }
                            className={cn(
                              'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-200 ease-out',
                              on
                                ? 'border-primary bg-primary/10 text-foreground'
                                : 'border-border/60 text-muted-foreground',
                            )}
                          >
                            {dayLabel[d]}
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
                <p className="text-muted-foreground text-xs">
                  {t(
                    'admin.wireless.ssids.daysHint',
                    'No day picked = every day. A window like 22:00–02:00 runs over midnight.',
                  )}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ssid-from">{t('admin.wireless.ssids.from', 'From')}</Label>
                    <Input id="ssid-from" type="time" {...register('scheduleFrom')} />
                    {err('scheduleFrom')}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ssid-to">{t('admin.wireless.ssids.to', 'To')}</Label>
                    <Input id="ssid-to" type="time" {...register('scheduleTo')} />
                    {err('scheduleTo')}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('admin.wireless.saving', 'Saving...') : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
