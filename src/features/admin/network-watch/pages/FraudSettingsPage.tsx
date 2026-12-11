'use client';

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
import { WatchNav } from '../components/WatchNav';
import { useFraudSettings, useSaveFraudSettings } from '../hooks/useNetworkWatch';
import type { FraudSettings } from '../types';
import { Can } from '@/lib/permissions';

const DEFAULTS: FraudSettings = {
  fraudEnabled: true,
  fraudEnforce: true,
  fraudWindowMinutes: 60,
  maxOtpPerPhone: 5,
  maxOtpPerMac: 8,
  maxPhonesPerMac: 3,
  maxMacsPerPhone: 4,
  maxTrialsPerSpot: 10,
  maxPaymentFailures: 3,
};

type NumKey = Exclude<keyof FraudSettings, 'fraudEnabled' | 'fraudEnforce'>;

export function FraudSettingsPage() {
  const { t } = useLocale();
  const settings = useFraudSettings();
  const save = useSaveFraudSettings();
  const [v, setV] = useState<FraudSettings>(DEFAULTS);

  useEffect(() => {
    if (settings.data) setV(settings.data);
  }, [settings.data]);

  const number = (k: NumKey, label: string, hint: string, min: number, max: number) => (
    <div className="space-y-1.5">
      <Label htmlFor={`nwf-${k}`}>{label}</Label>
      <Input
        id={`nwf-${k}`}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        className="w-32"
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
      toast.success(t('admin.networkWatch.fraudSettings.saved', 'Fraud rules saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.fraudSettings.title', 'Fraud rules')}
        subtitle={t(
          'admin.networkWatch.fraudSettings.subtitle',
          'Limits for the guest Wi-Fi fraud rules. A rule raises a flag when a limit is passed; the severity grows with how far it is passed.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch', url: '/admin/network-watch' },
          { label: 'Fraud rules' },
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
        <form
          onSubmit={submit}
          className="border-border/70 bg-card grid max-w-3xl gap-5 rounded-xl border p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-4">
            <Label htmlFor="nwf-enabled">{t('admin.networkWatch.fraudSettings.enabled', 'Fraud rules on')}</Label>
            <Switch
              id="nwf-enabled"
              checked={v.fraudEnabled}
              onCheckedChange={(x) => setV((p) => ({ ...p, fraudEnabled: x === true }))}
            />
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <Label htmlFor="nwf-enforce">
                {t('admin.networkWatch.fraudSettings.enforce', 'Refuse when a limit is passed')}
              </Label>
              <p className="text-muted-foreground text-xs">
                {t(
                  'admin.networkWatch.fraudSettings.enforceHint',
                  'Off = only flag. On = the portal also refuses the code or the trial.',
                )}
              </p>
            </div>
            <Switch
              id="nwf-enforce"
              checked={v.fraudEnforce}
              onCheckedChange={(x) => setV((p) => ({ ...p, fraudEnforce: x === true }))}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {number(
              'fraudWindowMinutes',
              t('admin.networkWatch.fraudSettings.window', 'Window (minutes)'),
              t('admin.networkWatch.fraudSettings.windowHint', 'Time span the code and trial limits count over.'),
              5,
              1440,
            )}
            {number(
              'maxOtpPerPhone',
              t('admin.networkWatch.fraudSettings.otpPhone', 'Codes per phone'),
              t('admin.networkWatch.fraudSettings.otpPhoneHint', 'Sign-in codes one number may ask for in the window.'),
              1,
              1000,
            )}
            {number(
              'maxOtpPerMac',
              t('admin.networkWatch.fraudSettings.otpMac', 'Codes per device'),
              t('admin.networkWatch.fraudSettings.otpMacHint', 'Sign-in codes one device may ask for in the window.'),
              1,
              1000,
            )}
            {number(
              'maxPhonesPerMac',
              t('admin.networkWatch.fraudSettings.phonesPerMac', 'Phones per device (24 h)'),
              t(
                'admin.networkWatch.fraudSettings.phonesPerMacHint',
                'More numbers than this on one device looks like trial farming by phone switching.',
              ),
              1,
              100,
            )}
            {number(
              'maxMacsPerPhone',
              t('admin.networkWatch.fraudSettings.macsPerPhone', 'Devices per phone (24 h)'),
              t('admin.networkWatch.fraudSettings.macsPerPhoneHint', 'One number used on more devices than this.'),
              1,
              100,
            )}
            {number(
              'maxTrialsPerSpot',
              t('admin.networkWatch.fraudSettings.trialsPerSpot', 'Trials per spot'),
              t(
                'admin.networkWatch.fraudSettings.trialsPerSpotHint',
                'Free trials one spot may start in the window, e.g. a device changing its MAC to farm trials.',
              ),
              1,
              10000,
            )}
            {number(
              'maxPaymentFailures',
              t('admin.networkWatch.fraudSettings.payFails', 'Failed payments in a row'),
              t('admin.networkWatch.fraudSettings.payFailsHint', 'Failed bKash checkouts by one phone in 24 h.'),
              1,
              100,
            )}
          </div>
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
