'use client';

import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Can } from '@/components/shared/Can';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { cn } from '@/lib/utils';
import { useLocale, useTranslations } from '@/i18n/locale-context';
import { useEmailTemplates, useSaveEmailTemplate, useSendTestTemplate } from '../hooks/use-email-templates';
import { EMAIL_TEMPLATE_SPECS, pickTemplate, unknownPlaceholders, type EmailTemplateSpec } from '../lib/email-templates';
import {
  emailTemplateSchema,
  testEmailSchema,
  type EmailTemplateFormValues,
  type TestEmailFormValues,
} from '../schemas/email-template.schema';
import type { EmailLocale, EmailTemplate, EmailTemplateCode } from '../types';

function useTemplateLabels() {
  const t = useTranslations();
  return (code: EmailTemplateCode): { title: string; hint: string } => {
    switch (code) {
      case 'subscription-will-expire':
        return {
          title: t('admin.settings.emailTpl.willExpire', 'Advanced expiry notice'),
          hint: t('admin.settings.emailTpl.willExpireHint', 'Sent before a subscription expires.'),
        };
      case 'subscription-expired':
        return {
          title: t('admin.settings.emailTpl.expired', 'Subscription expired'),
          hint: t('admin.settings.emailTpl.expiredHint', 'Sent when a subscription has expired.'),
        };
      case 'reset-password-request':
        return {
          title: t('admin.settings.emailTpl.resetRequest', 'Password reset request'),
          hint: t('admin.settings.emailTpl.resetRequestHint', 'Carries the reset code or link.'),
        };
      case 'password-reset-success':
        return {
          title: t('admin.settings.emailTpl.resetSuccess', 'Password reset successful'),
          hint: t('admin.settings.emailTpl.resetSuccessHint', 'Confirms that the password was changed.'),
        };
      case 'ticket-answered':
        return {
          title: t('admin.settings.emailTpl.ticketAnswered', 'Support ticket answered'),
          hint: t('admin.settings.emailTpl.ticketAnsweredHint', 'Sent when staff reply to a ticket.'),
        };
      case 'ticket-open-closed':
        return {
          title: t('admin.settings.emailTpl.ticketStatus', 'Support ticket update'),
          hint: t('admin.settings.emailTpl.ticketStatusHint', 'Sent when a ticket is opened or closed.'),
        };
    }
  };
}

/** Email templates tab (PHP Software Settings → Email Settings). */
export function EmailTemplatesTab() {
  const t = useTranslations();
  const labels = useTemplateLabels();
  const list = useEmailTemplates();
  const [code, setCode] = useState<EmailTemplateCode>(EMAIL_TEMPLATE_SPECS[0].code);
  const [locale, setLocale] = useState<EmailLocale>('en');

  if (list.isLoading) return <PageSkeleton variant="form" />;
  if (list.isError || !list.data) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.settings.emailTpl.loadFailed', 'Could not load email templates')}
        description={errorMessage(list.error)}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => list.refetch()}
      />
    );
  }

  const spec = EMAIL_TEMPLATE_SPECS.find((s) => s.code === code) ?? EMAIL_TEMPLATE_SPECS[0];
  const current = pickTemplate(list.data, code, locale);

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <Card className="border-border/70 bg-card/60 backdrop-blur-md h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> {t('admin.settings.emailTpl.listTitle', 'Templates')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 pt-0">
          {EMAIL_TEMPLATE_SPECS.map((s) => {
            const own = list.data.some((row) => row.code === s.code && row.tenantId !== null);
            return (
              <button
                key={s.code}
                type="button"
                onClick={() => setCode(s.code)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-left text-xs transition-colors',
                  s.code === code ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-muted/50 text-foreground',
                )}
              >
                <span className="block">{labels(s.code).title}</span>
                <span className="block text-xs text-muted-foreground font-normal">
                  {own ? t('admin.settings.emailTpl.customised', 'Customised') : t('admin.settings.emailTpl.default', 'Platform default')}
                </span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-border/70 bg-card/60 backdrop-blur-md">
        <CardHeader className="border-b border-border/50 pb-4 flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-base font-semibold">{labels(spec.code).title}</CardTitle>
            <CardDescription className="text-xs">{labels(spec.code).hint}</CardDescription>
          </div>
          <div className="flex rounded-lg border border-border/70 p-0.5" role="group" aria-label={t('admin.settings.emailTpl.language', 'Language')}>
            {(['en', 'bn'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLocale(l)}
                aria-pressed={locale === l}
                className={cn('rounded-md px-3 py-1 text-xs', locale === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
              >
                {l === 'en' ? t('admin.settings.emailTpl.english', 'English') : t('admin.settings.emailTpl.bangla', 'Bangla')}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="pt-5 space-y-5">
          <TemplateForm key={`${code}:${locale}:${current?.id ?? 'new'}`} spec={spec} locale={locale} current={current} />
          <TestSendForm code={code} locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}

function TemplateForm({ spec, locale, current }: { spec: EmailTemplateSpec; locale: EmailLocale; current: EmailTemplate | null }) {
  const { t, te } = useLocale();
  const save = useSaveEmailTemplate();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<EmailTemplateFormValues>({
    resolver: zodResolver(emailTemplateSchema) as Resolver<EmailTemplateFormValues>,
    defaultValues: { subject: current?.subject ?? '', body: current?.body ?? '' },
  });
  const unknown = unknownPlaceholders(`${watch('subject')} ${watch('body')}`, spec.placeholders);

  const onSubmit = (values: EmailTemplateFormValues) =>
    save.mutate(
      { code: spec.code, locale, ...values },
      {
        onSuccess: (saved) => {
          reset({ subject: saved.subject, body: saved.body });
          toast.success(t('admin.settings.emailTpl.saved', 'Email template saved'));
        },
      },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {current?.tenantId === null ? (
        <p className="text-xs text-muted-foreground">
          {t('admin.settings.emailTpl.usingDefault', 'You are seeing the platform default. Saving creates your own copy.')}
        </p>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="email-tpl-subject" className="text-xs">{t('admin.settings.emailTpl.subject', 'Subject')}</Label>
        <Input id="email-tpl-subject" className="text-xs" {...register('subject')} aria-invalid={Boolean(errors.subject)} />
        {errors.subject && <p className="text-xs text-destructive">{te(errors.subject.message ?? '')}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email-tpl-body" className="text-xs">{t('admin.settings.emailTpl.body', 'Message body')}</Label>
        <Textarea id="email-tpl-body" rows={9} className="text-xs font-mono" {...register('body')} aria-invalid={Boolean(errors.body)} />
        {errors.body && <p className="text-xs text-destructive">{te(errors.body.message ?? '')}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t('admin.settings.emailTpl.placeholders', 'Placeholders:')}</span>
        {spec.placeholders.length === 0 ? (
          <span>{t('admin.settings.emailTpl.noPlaceholders', 'none for this template')}</span>
        ) : (
          spec.placeholders.map((p) => (
            <Badge key={p} variant="outline" className="font-mono text-xs">{`{{${p}}}`}</Badge>
          ))
        )}
      </div>
      {unknown.length > 0 ? (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          {t('admin.settings.emailTpl.unknownPlaceholders', 'These placeholders are not filled for this template: {names}', {
            names: unknown.map((n) => `{{${n}}}`).join(', '),
          })}
        </p>
      ) : null}
      <Can code="Settings.Edit">
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={!isDirty || save.isPending} className="text-xs">
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {save.isPending ? t('admin.settings.general.saving', 'Saving…') : t('admin.settings.emailTpl.save', 'Save template')}
          </Button>
        </div>
      </Can>
    </form>
  );
}

function TestSendForm({ code, locale }: { code: EmailTemplateCode; locale: EmailLocale }) {
  const { t, te } = useLocale();
  const send = useSendTestTemplate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TestEmailFormValues>({
    resolver: zodResolver(testEmailSchema) as Resolver<TestEmailFormValues>,
    defaultValues: { toEmail: '' },
  });

  const onSubmit = (values: TestEmailFormValues) =>
    send.mutate(
      { toEmail: values.toEmail, code, locale },
      { onSuccess: () => toast.success(t('admin.settings.emailTpl.testQueued', 'Test email queued for {to}', { to: values.toEmail.trim() })) },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-2">
      <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
        <Send className="h-3.5 w-3.5 text-primary" /> {t('admin.settings.emailTpl.testTitle', 'Send this template as a test')}
      </div>
      <p className="text-xs text-muted-foreground">{t('admin.settings.emailTpl.testHint', 'Uses the saved version with sample values — save first if you changed it.')}</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          type="email"
          placeholder={t('admin.settings.email.placeholder', 'Recipient email')}
          aria-label={t('admin.settings.email.placeholder', 'Recipient email')}
          className="h-9 text-xs font-mono flex-1"
          {...register('toEmail')}
        />
        <Can code="Settings.Edit">
          <Button type="submit" size="sm" disabled={send.isPending} className="h-9 text-xs shrink-0">
            <Send className="mr-1.5 h-3.5 w-3.5" />
            {send.isPending ? t('admin.settings.email.sending', 'Sending…') : t('admin.settings.emailTpl.sendTest', 'Send test')}
          </Button>
        </Can>
      </div>
      {errors.toEmail && <p className="text-xs text-destructive">{te(errors.toEmail.message ?? '')}</p>}
    </form>
  );
}
