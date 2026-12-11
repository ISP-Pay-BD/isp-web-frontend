'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { platformService } from '@/lib/api/services/platform.service';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { PlatformPageHeader } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import type { PlatformSoftwareSettings } from '@/features/platform/types';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import {
  LEGAL_MAX_CHARS,
  softwareSettingsSchema,
  type SoftwareSettingsFormValues as SettingsForm,
} from '../schemas/software-settings.schema';
import { Can } from '@/lib/permissions';

function toForm(s: PlatformSoftwareSettings): SettingsForm {
  return {
    appName: s.appName,
    supportEmail: s.supportEmail,
    supportPhone: s.supportPhone,
    primaryBrandColor: s.primaryBrandColor,
    sessionTimeoutMinutes: String(s.sessionTimeoutMinutes),
    yearlyDiscountMonths: String(s.yearlyDiscountMonths),
    yearlyDiscountPercent: String(s.yearlyDiscountPercent),
    allowSelfRegistration: s.allowSelfRegistration,
    notificationWebhookUrl: s.notificationWebhookUrl,
    privacyPolicy: s.privacyPolicy,
    termsOfService: s.termsOfService,
  };
}

const FIELD_MAP: Record<string, keyof SettingsForm> = {
  app_name: 'appName',
  support_email: 'supportEmail',
  support_phone: 'supportPhone',
  primary_brand_color: 'primaryBrandColor',
  session_timeout_minutes: 'sessionTimeoutMinutes',
  yearly_discount_months: 'yearlyDiscountMonths',
  yearly_discount_percent: 'yearlyDiscountPercent',
  allow_self_registration: 'allowSelfRegistration',
  notification_webhook_url: 'notificationWebhookUrl',
  privacy_policy: 'privacyPolicy',
  terms_of_service: 'termsOfService',
};

export function SoftwareSettingsPage() {
  const { t, te } = useLocale();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'settings'],
    queryFn: ({ signal }) => platformService.getSoftwareSettings(signal),
  });

  const form = useForm<SettingsForm>({ resolver: zodResolver(softwareSettingsSchema) });

  useEffect(() => {
    if (data) form.reset(toForm(data));
  }, [data, form]);

  const saveMutation = useMutation({
    mutationFn: (v: SettingsForm) =>
      platformService.updateSoftwareSettings({
        app_name: v.appName,
        support_email: v.supportEmail,
        support_phone: v.supportPhone,
        primary_brand_color: v.primaryBrandColor,
        session_timeout_minutes: Number(v.sessionTimeoutMinutes) || 0,
        yearly_discount_months: Number(v.yearlyDiscountMonths) || 0,
        yearly_discount_percent: Number(v.yearlyDiscountPercent) || 0,
        allow_self_registration: Boolean(v.allowSelfRegistration),
        notification_webhook_url: v.notificationWebhookUrl,
        privacy_policy: v.privacyPolicy,
        terms_of_service: v.termsOfService,
      }),
    onSuccess: (saved) => {
      toast.success(t('platform.settings.software.toast.saved', 'Settings saved'));
      queryClient.setQueryData(['platform', 'settings'], saved);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'admins', 'packages'] });
    },
    onError: (err) =>
      handleApiError(err, (field, e) => {
        const key = FIELD_MAP[String(field)];
        if (key) form.setError(key, e);
      }),
  });

  if (isLoading) return <PageSkeleton variant="form" rows={5} />;
  if (error || !data) {
    return (
      <EmptyState variant="error"
        title={t('platform.settings.software.loadFailed', 'Failed to load settings')}
        description={error instanceof Error ? error.message : t('platform.settings.software.loadFailedHint', 'Could not retrieve software configuration.')}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const errors = form.formState.errors;
  const errorOf = (key: keyof SettingsForm) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? <p className="text-xs text-destructive">{te(message)}</p> : null;
  };
  const invalid = (key: keyof SettingsForm) => Boolean(errors[key]) || undefined;

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.settings.software.title', 'Software Settings')}
        subtitle={t('platform.settings.software.subtitle', 'Platform branding, support contacts, pricing display and registration policy')}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('common.crumb.settings', 'Settings') },
        ]}
        actions={
          <Can code="Platform.Settings.Edit">
            <Button variant="outline" size="sm" render={<Link href="/platform/maintenance" />}>
                {t('platform.settings.software.maintenanceLink', 'Maintenance mode')}
              </Button>
          </Can>
        }
      />

      <form onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))} noValidate className="space-y-6">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">{t('platform.settings.software.general', 'General')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="appName">{t('platform.settings.software.appName', 'Application Name')}</Label>
              <Input id="appName" aria-invalid={invalid('appName')} {...form.register('appName')} />
              {errorOf('appName')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="baseDomain">{t('platform.settings.software.baseDomain', 'Tenant Base Domain')}</Label>
              <Input id="baseDomain" value={data.baseDomain} readOnly disabled className="font-mono" />
              <p className="text-xs text-muted-foreground">{t('platform.settings.software.baseDomainHint', 'Set on the server (app.tenantBaseDomain).')}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="supportEmail">{t('platform.settings.software.supportEmail', 'Support Email')}</Label>
              <Input id="supportEmail" type="email" aria-invalid={invalid('supportEmail')} {...form.register('supportEmail')} />
              {errorOf('supportEmail')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="supportPhone">{t('platform.settings.software.supportPhone', 'Support Phone')}</Label>
              <Input id="supportPhone" aria-invalid={invalid('supportPhone')} {...form.register('supportPhone')} />
              {errorOf('supportPhone')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="primaryBrandColor">{t('platform.settings.software.brandColor', 'Primary Brand Color')}</Label>
              <div className="flex gap-2">
                <Input type="color" aria-label={t('platform.settings.software.brandColorPicker', 'Pick brand color')} {...form.register('primaryBrandColor')} className="h-9 w-14 p-1" />
                <Input id="primaryBrandColor" aria-invalid={invalid('primaryBrandColor')} {...form.register('primaryBrandColor')} className="font-mono text-xs" />
              </div>
              {errorOf('primaryBrandColor')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sessionTimeoutMinutes">{t('platform.settings.software.sessionTimeout', 'Session Timeout (minutes, 0 = default)')}</Label>
              <Input id="sessionTimeoutMinutes" type="number" min={0} aria-invalid={invalid('sessionTimeoutMinutes')} {...form.register('sessionTimeoutMinutes')} />
              {errorOf('sessionTimeoutMinutes')}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">{t('platform.settings.software.billingRegistration', 'Billing & Registration')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="yearlyDiscountMonths">{t('platform.settings.software.yearlyMonths', 'Yearly Free Months (0–11)')}</Label>
              <Input id="yearlyDiscountMonths" type="number" min={0} max={11} aria-invalid={invalid('yearlyDiscountMonths')} {...form.register('yearlyDiscountMonths')} />
              {errorOf('yearlyDiscountMonths')}
            </div>
            <div className="space-y-2">
              <Label htmlFor="yearlyDiscountPercent">{t('platform.settings.software.yearlyPercent', 'Yearly Discount Badge % (0–99)')}</Label>
              <Input id="yearlyDiscountPercent" type="number" min={0} max={99} aria-invalid={invalid('yearlyDiscountPercent')} {...form.register('yearlyDiscountPercent')} />
              {errorOf('yearlyDiscountPercent')}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="notificationWebhookUrl">{t('platform.settings.software.webhookUrl', 'Notification Webhook URL')}</Label>
              <Input id="notificationWebhookUrl" aria-invalid={invalid('notificationWebhookUrl')} {...form.register('notificationWebhookUrl')} className="font-mono text-xs" />
              {errorOf('notificationWebhookUrl')}
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/40 p-4 sm:col-span-2">
              <div>
                <div className="font-medium text-sm">{t('platform.settings.software.selfRegistration', 'Allow Self Registration')}</div>
                <div className="text-xs text-muted-foreground">{t('platform.settings.software.selfRegistrationHint', 'Let new ISPs sign up from the public /register page')}</div>
              </div>
              <Controller
                name="allowSelfRegistration"
                control={form.control}
                render={({ field }) => (
                  <Switch
                    aria-label={t('platform.settings.software.selfRegistration', 'Allow Self Registration')}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">{t('platform.settings.software.legalTitle', 'Legal pages')}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {t(
                'platform.settings.software.legalHint',
                'Shown at /privacy and /terms and linked from the site footer once they have text. Leave a box empty to keep that page unpublished. Blank lines separate paragraphs; start a line with # for a heading or - for a bullet.',
              )}
            </p>
          </CardHeader>
          <CardContent className="grid gap-5">
            {(
              [
                { id: 'privacyPolicy', label: t('platform.settings.software.privacyPolicy', 'Privacy Policy'), href: '/privacy' },
                { id: 'termsOfService', label: t('platform.settings.software.termsOfService', 'Terms of Service'), href: '/terms' },
              ] as const
            ).map((doc) => (
              <div key={doc.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={doc.id}>{doc.label}</Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatCount((form.watch(doc.id) ?? '').length)} / {formatCount(LEGAL_MAX_CHARS)}
                  </span>
                </div>
                <Textarea
                  id={doc.id}
                  rows={8}
                  maxLength={LEGAL_MAX_CHARS}
                  aria-invalid={invalid(doc.id)}
                  placeholder={t('platform.settings.software.legalPlaceholder', 'Write your {name} here', { name: doc.label.toLowerCase() })}
                  {...form.register(doc.id)}
                />
                {errorOf(doc.id)}
                {(data[doc.id] ?? '').trim() ? (
                  <Link href={doc.href} target="_blank" className="text-xs text-primary hover:underline">
                    {t('platform.settings.software.viewPublished', 'View published page ({href})', { href: doc.href })}
                  </Link>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Can code="Platform.Settings.Edit">
            <Button type="submit" disabled={saveMutation.isPending} className="bg-primary hover:bg-primary/90">
              <Save className="mr-1.5 h-4 w-4" />
              {saveMutation.isPending ? t('platform.settings.software.saving', 'Saving...') : t('platform.settings.software.save', 'Save Settings')}
            </Button>
          </Can>
        </div>
      </form>
    </div>
  );
}
