'use client';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { RadiusNav } from '../components/RadiusNav';
import { radiusSettingsSchema, type RadiusSettingsValues } from '../schemas/radius.schema';
import { useRadiusSettings, useSaveRadiusSettings } from '../hooks/useRadius';
import type { RadiusSettings } from '../types';
import { Can } from '@/lib/permissions';

function toForm(s: RadiusSettings): RadiusSettingsValues {
  return {
    enabled: s.enabled,
    serverHost: s.serverHost ?? '',
    authPort: s.authPort,
    acctPort: s.acctPort,
    expiredAction: s.expiredAction === 'pool' ? 'pool' : 'reject',
    expiredPool: s.expiredPool ?? '',
    simultaneousUse: s.simultaneousUse,
    interimInterval: s.interimInterval,
  };
}

function SettingsForm({ settings }: { settings: RadiusSettings }) {
  const { t, te } = useLocale();
  const save = useSaveRadiusSettings();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<RadiusSettingsValues>({
    resolver: zodResolver(radiusSettingsSchema),
    values: toForm(settings),
  });
  const action = useWatch({ control, name: 'expiredAction' });

  const err = (key: keyof RadiusSettingsValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const onSubmit = async (v: RadiusSettingsValues) => {
    try {
      await save.mutateAsync(v);
      toast.success(t('admin.radius.settings.saved', 'RADIUS settings saved'));
    } catch (e) {
      handleApiError(e, setError);
    }
  };

  const card =
    'border-border/60 bg-card/60 space-y-4 rounded-xl border p-5 shadow-sm backdrop-blur-sm';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 lg:grid-cols-2">
      <section className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-foreground text-sm font-semibold">
              {t('admin.radius.settings.serverTitle', 'RADIUS server')}
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              {t(
                'admin.radius.settings.serverHint',
                'When on, customers are written to RADIUS every minute and routers set up from the NAS page log users in through it.',
              )}
            </p>
          </div>
          <Controller
            control={control}
            name="enabled"
            render={({ field }) => (
              <Switch
                aria-label={t('admin.radius.settings.enabled', 'RADIUS on')}
                checked={field.value}
                onCheckedChange={(on) => field.onChange(Boolean(on))}
              />
            )}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="serverHost">
            {t('admin.radius.settings.host', 'Server IP or host name')}
          </Label>
          <Input
            id="serverHost"
            className="font-mono"
            aria-invalid={Boolean(errors.serverHost) || undefined}
            {...register('serverHost')}
          />
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.radius.settings.hostHint',
              'The address routers send RADIUS to. It must be the same machine as this panel’s API.',
            )}
          </p>
          {err('serverHost')}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="authPort">{t('admin.radius.settings.authPort', 'Auth port')}</Label>
            <Input
              id="authPort"
              type="number"
              className="font-mono"
              {...register('authPort', { valueAsNumber: true })}
            />
            {err('authPort')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acctPort">
              {t('admin.radius.settings.acctPort', 'Accounting port')}
            </Label>
            <Input
              id="acctPort"
              type="number"
              className="font-mono"
              {...register('acctPort', { valueAsNumber: true })}
            />
            {err('acctPort')}
          </div>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-foreground text-sm font-semibold">
          {t('admin.radius.settings.policyTitle', 'Login rules')}
        </h2>
        <div className="space-y-1.5">
          <Label>{t('admin.radius.settings.expired', 'When an account expires')}</Label>
          <Controller
            control={control}
            name="expiredAction"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      value: 'reject',
                      title: t('admin.radius.settings.reject', 'Refuse the login'),
                      hint: t('admin.radius.settings.rejectHint', 'No internet until they pay.'),
                    },
                    {
                      value: 'pool',
                      title: t('admin.radius.settings.pool', 'Let in on a “please pay” pool'),
                      hint: t(
                        'admin.radius.settings.poolHint',
                        'Slow speed on a separate pool you redirect to the pay page.',
                      ),
                    },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => field.onChange(o.value)}
                    aria-pressed={field.value === o.value}
                    className={cn(
                      'rounded-lg border p-3 text-left transition-colors duration-200 ease-out',
                      field.value === o.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border/60 hover:border-primary/40',
                    )}
                  >
                    <p className="text-foreground text-sm font-medium">{o.title}</p>
                    <p className="text-muted-foreground mt-0.5 text-xs">{o.hint}</p>
                  </button>
                ))}
              </div>
            )}
          />
        </div>
        {action === 'pool' ? (
          <div className="space-y-1.5">
            <Label htmlFor="expiredPool">
              {t('admin.radius.settings.poolName', 'Router IP pool for expired users')}
            </Label>
            <Input
              id="expiredPool"
              className="font-mono"
              placeholder="expired-pool"
              {...register('expiredPool')}
            />
            {err('expiredPool')}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="simultaneousUse">
              {t('admin.radius.settings.simultaneous', 'Devices per account')}
            </Label>
            <Input
              id="simultaneousUse"
              type="number"
              className="font-mono"
              {...register('simultaneousUse', { valueAsNumber: true })}
            />
            <p className="text-muted-foreground text-xs">
              {t('admin.radius.settings.simultaneousHint', '0 = no limit')}
            </p>
            {err('simultaneousUse')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="interimInterval">
              {t('admin.radius.settings.interim', 'Accounting update (seconds)')}
            </Label>
            <Input
              id="interimInterval"
              type="number"
              className="font-mono"
              {...register('interimInterval', { valueAsNumber: true })}
            />
            {err('interimInterval')}
          </div>
        </div>
      </section>

      <div className="flex justify-end lg:col-span-2">
        <Can code="Radius.Settings">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? t('admin.radius.saving', 'Saving...') : t('common.save', 'Save')}
          </Button>
        </Can>
      </div>
    </form>
  );
}

export function RadiusSettingsPage() {
  const { t } = useLocale();
  const settings = useRadiusSettings();
  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.radius.settings.title', 'RADIUS settings')}
        subtitle={t(
          'admin.radius.settings.subtitle',
          'Server address and the rules every login is checked against.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'RADIUS', url: '/admin/radius' },
          { label: 'Settings' },
        ]}
      />
      <RadiusNav />
      {settings.isLoading ? (
        <PageSkeleton variant="form" />
      ) : settings.isError || !settings.data ? (
        <EmptyState
          variant="error"
          title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
          description={settings.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => settings.refetch()}
        />
      ) : (
        <SettingsForm settings={settings.data} />
      )}
    </div>
  );
}
