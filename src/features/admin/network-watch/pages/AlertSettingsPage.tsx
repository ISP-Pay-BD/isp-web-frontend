'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { WatchNav } from '../components/WatchNav';
import { useAlertSettings, useSaveAlertSettings } from '../hooks/useNetworkWatch';
import { timeOrNull } from '../utils';
import type { AlertSettings } from '../types';
import { Can } from '@/lib/permissions';

const DEFAULTS: AlertSettings = {
  alertEnabled: true,
  thresholdMinutes: 10,
  watchSpots: true,
  watchAps: true,
  watchRouters: true,
  notifyInApp: true,
  notifySms: false,
  notifyPush: false,
  notifyOwner: true,
  alertPhone: null,
  quietEnabled: false,
  quietFrom: null,
  quietTo: null,
  renotifyMinutes: 60,
  flapWindowMinutes: 15,
};

type BoolKey = {
  [K in keyof AlertSettings]: AlertSettings[K] extends boolean ? K : never;
}[keyof AlertSettings];
type NumKey = {
  [K in keyof AlertSettings]: AlertSettings[K] extends number ? K : never;
}[keyof AlertSettings];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border/70 bg-card space-y-4 rounded-xl border p-5 shadow-sm">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function AlertSettingsPage() {
  const { t } = useLocale();
  const settings = useAlertSettings();
  const save = useSaveAlertSettings();
  const [v, setV] = useState<AlertSettings>(DEFAULTS);

  useEffect(() => {
    if (settings.data) setV(settings.data);
  }, [settings.data]);

  const toggle = (k: BoolKey, label: string, hint?: string) => (
    <div className="flex items-start justify-between gap-4">
      <div>
        <Label htmlFor={`nw-${k}`}>{label}</Label>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      <Switch
        id={`nw-${k}`}
        checked={v[k]}
        onCheckedChange={(x) => setV((p) => ({ ...p, [k]: x === true }))}
      />
    </div>
  );

  const number = (k: NumKey, label: string, hint: string, min: number, max: number) => (
    <div className="space-y-1.5">
      <Label htmlFor={`nw-${k}`}>{label}</Label>
      <Input
        id={`nw-${k}`}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        className="w-40"
        value={String(v[k])}
        onChange={(e) => setV((p) => ({ ...p, [k]: Number(e.target.value) }))}
      />
      <p className="text-muted-foreground text-xs">{hint}</p>
    </div>
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await save.mutateAsync(v);
      toast.success(t('admin.networkWatch.settings.saved', 'Alert settings saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.settings.title', 'Alert settings')}
        subtitle={t(
          'admin.networkWatch.settings.subtitle',
          'When a spot, AP or router counts as down, who hears about it, and when to stay quiet.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch', url: '/admin/network-watch' },
          { label: 'Alert settings' },
        ]}
      />
      <WatchNav />
      {settings.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkWatch.loadFailed', 'Could not load network watch')}
          description={settings.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => settings.refetch()}
        />
      ) : (
        <form onSubmit={submit} className="grid max-w-3xl gap-4">
          <Section title={t('admin.networkWatch.settings.what', 'What to watch')}>
            {toggle('alertEnabled', t('admin.networkWatch.settings.enabled', 'Down alerts on'))}
            {toggle('watchSpots', t('admin.networkWatch.settings.watchSpots', 'Guest Wi-Fi spots'))}
            {toggle('watchAps', t('admin.networkWatch.settings.watchAps', 'Wi-Fi access points'))}
            {toggle('watchRouters', t('admin.networkWatch.settings.watchRouters', 'Routers'))}
            {number(
              'thresholdMinutes',
              t('admin.networkWatch.settings.threshold', 'Down after (minutes)'),
              t(
                'admin.networkWatch.settings.thresholdHint',
                'How long a device must be silent or reported down before an incident opens.',
              ),
              1,
              1440,
            )}
          </Section>
          <Section title={t('admin.networkWatch.settings.who', 'Who gets told')}>
            {toggle('notifyInApp', t('admin.networkWatch.settings.inApp', 'In-app notification'))}
            {toggle(
              'notifySms',
              t('admin.networkWatch.settings.sms', 'SMS'),
              t('admin.networkWatch.settings.smsHint', 'Uses your SMS balance.'),
            )}
            {v.notifySms ? (
              <div className="space-y-1.5">
                <Label htmlFor="nw-phone">{t('admin.networkWatch.settings.phone', 'Alert phone')}</Label>
                <Input
                  id="nw-phone"
                  inputMode="tel"
                  className="w-56"
                  placeholder="01712345678"
                  value={v.alertPhone ?? ''}
                  onChange={(e) => setV((p) => ({ ...p, alertPhone: e.target.value }))}
                />
                <p className="text-muted-foreground text-xs">
                  {t('admin.networkWatch.settings.phoneHint', "Empty = the main admin's mobile.")}
                </p>
              </div>
            ) : null}
            {toggle('notifyPush', t('admin.networkWatch.settings.push', 'Push to the admin app'))}
            {toggle(
              'notifyOwner',
              t('admin.networkWatch.settings.owner', 'Tell the spot owner'),
              t(
                'admin.networkWatch.settings.ownerHint',
                'The customer who hosts a guest spot gets an SMS and a portal notice when it goes down and comes back.',
              ),
            )}
          </Section>
          <Section title={t('admin.networkWatch.settings.noise', 'Reminders and noise')}>
            {number(
              'renotifyMinutes',
              t('admin.networkWatch.settings.renotify', 'Remind every (minutes)'),
              t('admin.networkWatch.settings.renotifyHint', 'While still down. 0 = never remind.'),
              0,
              10080,
            )}
            {number(
              'flapWindowMinutes',
              t('admin.networkWatch.settings.flap', 'Flap window (minutes)'),
              t(
                'admin.networkWatch.settings.flapHint',
                'A device that drops again within this time reopens the same incident without a new alert; "back up" waits this long too.',
              ),
              0,
              1440,
            )}
            {toggle(
              'quietEnabled',
              t('admin.networkWatch.settings.quiet', 'Quiet hours'),
              t('admin.networkWatch.settings.quietHint', 'Alerts wait until quiet hours end.'),
            )}
            {v.quietEnabled ? (
              <div className="flex flex-wrap gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="nw-qf">{t('admin.networkWatch.settings.quietFrom', 'From')}</Label>
                  <Input
                    id="nw-qf"
                    type="time"
                    className="w-36"
                    value={v.quietFrom ?? ''}
                    onChange={(e) => setV((p) => ({ ...p, quietFrom: timeOrNull(e.target.value) }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="nw-qt">{t('admin.networkWatch.settings.quietTo', 'To')}</Label>
                  <Input
                    id="nw-qt"
                    type="time"
                    className="w-36"
                    value={v.quietTo ?? ''}
                    onChange={(e) => setV((p) => ({ ...p, quietTo: timeOrNull(e.target.value) }))}
                  />
                </div>
              </div>
            ) : null}
          </Section>
          <div>
            <Can code="NetworkWatch.Edit">
              <Button type="submit" disabled={save.isPending || settings.isLoading}>
                {t('common.save', 'Save')}
              </Button>
            </Can>
          </div>
        </form>
      )}
    </div>
  );
}
