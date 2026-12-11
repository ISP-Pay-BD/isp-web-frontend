'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '../components/GuestNav';
import { useGuestDashboard, useGuestSettings, useSaveSettings } from '../hooks/useGuestWifi';
import {
  fieldErrors,
  fromCents,
  settingsSchema,
  type SettingsFormValues,
} from '../schemas/guest.schema';
import { taka, type GuestSettings } from '../types';

function toForm(s: GuestSettings | undefined): SettingsFormValues {
  return {
    enabled: s?.enabled ?? false,
    ownerSharePercent: String(s?.ownerSharePercent ?? 40),
    trialMinutes: String(s?.trialMinutes ?? 10),
    minPayout: fromCents(s?.minPayoutCents ?? 50_000),
    publicSsid: s?.publicSsid ?? 'ISP Free WiFi',
    portalTitle: s?.portalTitle ?? '',
  };
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-border/70 bg-card rounded-xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p> : null}
    </div>
  );
}

export function GuestOverviewPage() {
  const { t, te } = useLocale();
  const dash = useGuestDashboard();
  const settings = useGuestSettings();
  const save = useSaveSettings();
  const [v, setV] = useState<SettingsFormValues>(() => toForm(undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings.data) setV(toForm(settings.data));
  }, [settings.data]);

  const set = <K extends keyof SettingsFormValues>(k: K, value: SettingsFormValues[K]) =>
    setV((p) => ({ ...p, [k]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = settingsSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    try {
      await save.mutateAsync(parsed.data);
      toast.success(t('admin.guestWifi.settings.saved', 'Guest Wi-Fi settings saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  const d = dash.data;
  const err = (k: keyof SettingsFormValues) =>
    errors[k] ? <p className="text-destructive text-xs">{te(errors[k])}</p> : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.title', 'Guest Wi-Fi')}
        subtitle={t(
          'admin.guestWifi.subtitle',
          "Customers' routers share an open SSID. Guests sign in with their phone, try it free, then buy a pass with bKash or a voucher. Owners earn a share.",
        )}
        breadcrumb={[{ label: 'Dashboard', url: '/admin/dashboard' }, { label: 'Guest Wi-Fi' }]}
      />
      <GuestNav />
      {dash.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={dash.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => dash.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat
            label={t('admin.guestWifi.stats.spots', 'Spots online')}
            value={d ? `${d.spotsOnline}/${d.spots}` : '—'}
          />
          <Stat
            label={t('admin.guestWifi.stats.guests', 'Guests online')}
            value={d ? String(d.guestsOnline) : '—'}
            hint={
              d
                ? t('admin.guestWifi.stats.passes', '{n} passes running', {
                    n: String(d.passesActive),
                  })
                : undefined
            }
          />
          <Stat
            label={t('admin.guestWifi.stats.salesToday', 'Sales today')}
            value={d ? taka(d.salesTodayCents) : '—'}
            hint={
              d
                ? t('admin.guestWifi.stats.trials', '{n} free trials today', {
                    n: String(d.trialsToday),
                  })
                : undefined
            }
          />
          <Stat
            label={t('admin.guestWifi.stats.sales30', 'Sales, 30 days')}
            value={d ? taka(d.sales30dCents) : '—'}
            hint={
              d
                ? t('admin.guestWifi.stats.ownerShare', 'Owners earned {amount}', {
                    amount: taka(d.ownerShare30dCents),
                  })
                : undefined
            }
          />
          <Stat
            label={t('admin.guestWifi.stats.payouts', 'Payouts waiting')}
            value={d ? String(d.payoutsPending) : '—'}
            hint={d ? taka(d.payoutsPendingCents) : undefined}
          />
          <Stat
            label={t('admin.guestWifi.stats.vouchers', 'Unused vouchers')}
            value={d ? String(d.vouchersUnused) : '—'}
          />
        </div>
      )}

      <form
        onSubmit={submit}
        noValidate
        className="border-border/70 bg-card space-y-4 rounded-xl border p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">
              {t('admin.guestWifi.settings.title', 'Settings')}
            </h2>
            <p className="text-muted-foreground text-xs">
              {t(
                'admin.guestWifi.settings.hint',
                'Apply to every spot. A spot can override the owner share.',
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="gw-enabled">
              {t('admin.guestWifi.settings.enabled', 'Guest Wi-Fi on')}
            </Label>
            <Switch
              id="gw-enabled"
              checked={v.enabled}
              onCheckedChange={(x) => set('enabled', x === true)}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="gw-ssid">
              {t('admin.guestWifi.settings.ssid', 'Guest network name (SSID)')}
            </Label>
            <Input
              id="gw-ssid"
              maxLength={32}
              value={v.publicSsid}
              onChange={(e) => set('publicSsid', e.target.value)}
            />
            {err('publicSsid')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-title">
              {t('admin.guestWifi.settings.portalTitle', 'Sign-in page title')}
            </Label>
            <Input
              id="gw-title"
              maxLength={128}
              value={v.portalTitle}
              onChange={(e) => set('portalTitle', e.target.value)}
            />
            {err('portalTitle')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-trial">
              {t('admin.guestWifi.settings.trial', 'Free trial (minutes, 0 = off)')}
            </Label>
            <Input
              id="gw-trial"
              inputMode="numeric"
              value={v.trialMinutes}
              onChange={(e) => set('trialMinutes', e.target.value)}
            />
            {err('trialMinutes')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-share">{t('admin.guestWifi.settings.share', 'Owner share %')}</Label>
            <Input
              id="gw-share"
              inputMode="decimal"
              value={v.ownerSharePercent}
              onChange={(e) => set('ownerSharePercent', e.target.value)}
            />
            {err('ownerSharePercent')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-min">
              {t('admin.guestWifi.settings.minPayout', 'Smallest payout (BDT)')}
            </Label>
            <Input
              id="gw-min"
              inputMode="decimal"
              value={v.minPayout}
              onChange={(e) => set('minPayout', e.target.value)}
            />
            {err('minPayout')}
          </div>
        </div>
        <div className="flex justify-end">
          <Can code="GuestPayouts.Configure">
            <Button type="submit" disabled={save.isPending || settings.isLoading}>
              {t('common.save', 'Save')}
            </Button>
          </Can>
        </div>
      </form>
    </div>
  );
}
