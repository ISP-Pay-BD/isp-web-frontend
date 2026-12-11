'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, Printer, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Can } from '@/components/shared/Can';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { usePaymentDetails, useUpdatePayment } from '../hooks/use-payment-admin';
import { BILLING_MONTHS, PAYMENT_METHODS, type PaymentDetails } from '../lib/payment-admin';
import { paymentEditSchema, type PaymentEditValues } from '../schemas/payment-edit.schema';
import { usePaymentsBasePath } from '@/features/admin/customer-payments/lib/base-path';
import { useAccessStore } from '@/stores/access-store';

const FIELD_MAP: Record<string, keyof PaymentEditValues> = {
  amount: 'amountBdt',
  amount_cents: 'amountBdt',
  month: 'month',
  method: 'method',
  paid_via: 'method',
  status: 'status',
  reference: 'reference',
  method_trx: 'reference',
  note: 'note',
  paid_at: 'paidAt',
};

/** Full edit of one payment (PHP CustomerPayment edit modal) — GET + PATCH /v1/payments/{id}. */
export function EditCustomerPaymentPage() {
  const { t } = useLocale();
  const { id } = useParams<{ id: string }>();
  const details = usePaymentDetails(id);

  if (details.isLoading) return <PageSkeleton variant="form" />;
  if (details.isError || !details.data) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.customerPayments.edit.loadFailed', 'Could not load this payment')}
        description={errorMessage(details.error)}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => details.refetch()}
      />
    );
  }
  return <EditForm key={details.dataUpdatedAt} payment={details.data} />;
}

function EditForm({ payment }: { payment: PaymentDetails }) {
  const platform = useAccessStore((s) => s.portal === 'platform');
  const paymentsBase = usePaymentsBasePath();
  const { t, te, locale } = useLocale();
  const router = useRouter();
  const update = useUpdatePayment(payment.id);
  const method = payment.method || 'Cash';
  const methods = (PAYMENT_METHODS as readonly string[]).includes(method) ? [...PAYMENT_METHODS] : [method, ...PAYMENT_METHODS];
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<PaymentEditValues>({
    resolver: zodResolver(paymentEditSchema) as Resolver<PaymentEditValues>,
    defaultValues: {
      amountBdt: payment.amountBdt,
      month: payment.month || BILLING_MONTHS[new Date().getMonth()],
      method,
      status: payment.status,
      reference: payment.reference,
      note: payment.note,
      paidAt: payment.paidAtLocal,
    },
  });

  const monthItems = useMemo(
    () =>
      Object.fromEntries(
        BILLING_MONTHS.map((m, i) => [m, new Date(2000, i, 1).toLocaleString(locale === 'bn' ? 'bn-BD' : 'en', { month: 'long' })]),
      ),
    [locale],
  );
  const methodItems = Object.fromEntries(
    methods.map((m) => [m, m === 'Cash' ? t('admin.customerPayments.method.cash', 'Cash') : m === 'Bank' ? t('admin.customerPayments.method.bankTransfer', 'Bank transfer') : m]),
  );
  const statusItems = {
    successful: t('admin.customerPayments.status.paid', 'Paid'),
    pending: t('admin.customerPayments.status.pending', 'Pending'),
    failed: t('admin.customerPayments.status.failed', 'Failed'),
  };

  const onSubmit = (values: PaymentEditValues) =>
    update.mutate(values, {
      onSuccess: () => router.push(paymentsBase),
      onError: (err) => {
        toast.error(err.message);
        if (err instanceof ApiError && err.details) {
          for (const [key, messages] of Object.entries(err.details)) {
            const field = FIELD_MAP[key];
            const message = Array.isArray(messages) ? messages[0] : messages;
            if (field && message) setError(field, { type: 'server', message: String(message) });
          }
        }
      },
    });

  const fieldError = (name: keyof PaymentEditValues) =>
    errors[name] ? <p className="text-xs text-destructive">{te(errors[name]?.message ?? '')}</p> : null;

  return (
    <div className="w-full space-y-6 pb-16">
      <PageHeader
        title={t('admin.customerPayments.edit.title', 'Edit Payment')}
        subtitle={t('admin.customerPayments.edit.subtitle', 'Invoice INV-{id} · {name}', { id: payment.id, name: payment.customerName || '—' })}
        breadcrumb={[
          { label: t('admin.customerPayments.list.breadcrumbAdmin', 'Admin'), url: '/admin/dashboard' },
          { label: t('admin.customerPayments.list.title', 'Customer Payments'), url: paymentsBase },
          { label: t('admin.customerPayments.edit.title', 'Edit Payment') },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-xs" render={<Link href={paymentsBase} />}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> {t('admin.customerPayments.form.backToPayments', 'Back to payments')}
            </Button>
            <Button variant="outline" size="sm" className="text-xs" render={<Link href={`${paymentsBase}/${payment.id}/pos`} />}>
              <Printer className="mr-1.5 h-3.5 w-3.5" /> {t('admin.customerPayments.list.posSlip', 'POS Slip')}
            </Button>
          </div>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.customerPayments.form.details', 'Payment Details')}</CardTitle>
            <CardDescription>{t('admin.customerPayments.edit.hint', 'Changing the status to Paid records the collection; the customer is not changed here.')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-amount">{t('admin.customerPayments.form.amount', 'Amount (৳)')} *</Label>
                <Input id="edit-amount" type="number" step="0.01" min="0" className="font-mono tabular-nums" {...register('amountBdt')} />
                {fieldError('amountBdt')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-month">{t('admin.customerPayments.form.billingMonth', 'Billing month')} *</Label>
                <Select value={watch('month')} onValueChange={(v) => v && setValue('month', v, { shouldValidate: true, shouldDirty: true })} items={monthItems}>
                  <SelectTrigger id="edit-month">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BILLING_MONTHS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {monthItems[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldError('month')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-method">{t('admin.customerPayments.edit.method', 'Payment method')} *</Label>
                <Select value={watch('method')} onValueChange={(v) => v && setValue('method', v, { shouldValidate: true, shouldDirty: true })} items={methodItems}>
                  <SelectTrigger id="edit-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {methods.map((m) => (
                      <SelectItem key={m} value={m}>
                        {methodItems[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldError('method')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-status">{t('admin.customerPayments.edit.status', 'Status')} *</Label>
                <Select
                  value={watch('status')}
                  onValueChange={(v) => v && setValue('status', v as PaymentEditValues['status'], { shouldValidate: true, shouldDirty: true })}
                  items={statusItems}
                >
                  <SelectTrigger id="edit-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['successful', 'pending', 'failed'] as const).map((s) => (
                      <SelectItem key={s} value={s}>
                        {statusItems[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldError('status')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-reference">{t('admin.customerPayments.edit.reference', 'TrxID / Reference')}</Label>
                <Input id="edit-reference" className="font-mono" {...register('reference')} />
                {fieldError('reference')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-paid-at">{t('admin.customerPayments.edit.paidAt', 'Paid at')}</Label>
                <Input id="edit-paid-at" type="datetime-local" {...register('paidAt')} />
                {fieldError('paidAt')}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-note">{t('admin.customerPayments.edit.note', 'Note')}</Label>
              <Textarea id="edit-note" rows={3} {...register('note')} />
              {fieldError('note')}
            </div>
            <Can code={platform ? 'Platform.Billing.Manage' : 'Payments.Edit'}>
              <div className="flex justify-end">
                <Button type="submit" disabled={!isDirty || update.isPending}>
                  {update.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
                  {t('admin.customerPayments.edit.save', 'Save changes')}
                </Button>
              </div>
            </Can>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t('admin.customerPayments.form.customer', 'Customer')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="font-semibold text-foreground">{payment.customerName || '—'}</div>
            <div className="text-xs text-muted-foreground font-mono">
              {t('admin.customerPayments.list.id', 'ID')}: {payment.customerId || '—'}
              {payment.customerPhone ? ` · ${payment.customerPhone}` : ''}
            </div>
            {payment.packageName ? <div className="text-xs text-muted-foreground">{payment.packageName}</div> : null}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
