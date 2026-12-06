'use client';

import { useMemo, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FilePlus2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApiError } from '@/lib/api/client';
import { useLocale } from '@/i18n/locale-context';
import { CustomerPicker } from './CustomerPicker';
import { useCreateManualInvoice } from '../hooks/use-payment-admin';
import { BILLING_MONTHS } from '../lib/payment-admin';
import { manualInvoiceSchema, type ManualInvoiceValues } from '../schemas/manual-invoice.schema';
import type { CustomerOption } from '../types';

const FIELD_MAP: Record<string, keyof ManualInvoiceValues> = {
  customer_id: 'customerId',
  amount_cents: 'amountBdt',
  month: 'month',
  note: 'note',
};

/** "Manual Invoice" (PHP CustomerPayment::saveManualInvoice): a pending bill for one customer. */
export function ManualInvoiceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t, te, locale } = useLocale();
  const create = useCreateManualInvoice();
  const [customer, setCustomer] = useState<CustomerOption | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    reset,
    formState: { errors },
  } = useForm<ManualInvoiceValues>({
    resolver: zodResolver(manualInvoiceSchema) as Resolver<ManualInvoiceValues>,
    defaultValues: { customerId: '', amountBdt: undefined as unknown as number, month: BILLING_MONTHS[new Date().getMonth()], note: '' },
  });
  const monthItems = useMemo(
    () =>
      Object.fromEntries(
        BILLING_MONTHS.map((m, i) => [m, new Date(2000, i, 1).toLocaleString(locale === 'bn' ? 'bn-BD' : 'en', { month: 'long' })]),
      ),
    [locale],
  );

  const close = (next: boolean) => {
    if (!next) {
      reset();
      setCustomer(null);
    }
    onOpenChange(next);
  };

  const pick = (c: CustomerOption | null) => {
    setCustomer(c);
    setValue('customerId', c?.id ?? '', { shouldValidate: Boolean(c) });
    if (c?.packagePrice) setValue('amountBdt', c.packagePrice, { shouldValidate: true });
  };

  const onSubmit = (values: ManualInvoiceValues) =>
    create.mutate(values, {
      onSuccess: () => close(false),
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

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FilePlus2 className="h-4 w-4 text-primary" /> {t('admin.customerPayments.manualInvoice.title', 'Manual Invoice')}
          </DialogTitle>
          <DialogDescription>
            {t('admin.customerPayments.manualInvoice.desc', 'Create a pending invoice for a customer. It shows as due until it is collected.')}
          </DialogDescription>
        </DialogHeader>
        <form id="manual-invoice-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t('admin.customerPayments.form.customer', 'Customer')} *</Label>
            <CustomerPicker value={customer} onChange={pick} invalid={Boolean(errors.customerId)} />
            {errors.customerId && <p className="text-xs text-destructive">{te(errors.customerId.message ?? '')}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="manual-amount">{t('admin.customerPayments.form.amount', 'Amount (৳)')} *</Label>
              <Input id="manual-amount" type="number" step="0.01" min="0" className="font-mono" {...register('amountBdt')} />
              {errors.amountBdt && <p className="text-xs text-destructive">{te(errors.amountBdt.message ?? '')}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="manual-month">{t('admin.customerPayments.form.billingMonth', 'Billing month')} *</Label>
              <Select value={watch('month')} onValueChange={(v) => v && setValue('month', v, { shouldValidate: true })} items={monthItems}>
                <SelectTrigger id="manual-month">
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
              {errors.month && <p className="text-xs text-destructive">{te(errors.month.message ?? '')}</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-note">{t('admin.customerPayments.manualInvoice.note', 'Note')}</Label>
            <Textarea id="manual-note" rows={3} {...register('note')} />
            {errors.note && <p className="text-xs text-destructive">{te(errors.note.message ?? '')}</p>}
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)} disabled={create.isPending}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button type="submit" form="manual-invoice-form" disabled={create.isPending}>
            {create.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FilePlus2 className="mr-1.5 h-4 w-4" />}
            {t('admin.customerPayments.manualInvoice.submit', 'Create invoice')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
