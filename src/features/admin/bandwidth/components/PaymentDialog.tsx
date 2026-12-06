'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatBdtWithSymbol } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { usePayBandwidthInvoice } from '../hooks/useBandwidthSell';
import { SELL_PAYMENT_METHODS, type PayableInvoice } from '../types';
import { applyServerErrors, isoDay, paymentMethodLabel } from '../utils';
import { paymentFormSchema, type PaymentFormValues } from '../schemas';
import { FieldError, OptionSelect } from './OptionSelect';

interface PaymentDialogProps {
  invoice: PayableInvoice | null;
  onOpenChange: (open: boolean) => void;
}

function initial(inv: PayableInvoice): PaymentFormValues {
  return {
    receivedAmount: inv.receivedAmount ? String(inv.receivedAmount) : '',
    discount: inv.discount ? String(inv.discount) : '',
    vatAmount: '',
    paymentDate: isoDay(),
    paymentMethod: SELL_PAYMENT_METHODS.some((m) => m.value === inv.paymentMethod) ? inv.paymentMethod : '',
    paidBy: inv.paidBy,
    receivedBy: inv.receivedBy,
    description: inv.remarks,
  };
}

const API_FIELDS: Record<string, keyof PaymentFormValues> = {
  received_amount: 'receivedAmount',
  discount: 'discount',
  vat_amount: 'vatAmount',
  payment_date: 'paymentDate',
  payment_method: 'paymentMethod',
  paid_by: 'paidBy',
  received_by: 'receivedBy',
  description: 'description',
};

/** Records the collection state of a sell invoice (POST …/invoices/{rid}/payments). */
export function PaymentDialog({ invoice, onOpenChange }: PaymentDialogProps) {
  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-6 border-border/80 shadow-[var(--shadow-md)]">
        {invoice ? <PaymentForm key={invoice.requisitionId} invoice={invoice} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function PaymentForm({ invoice, onDone }: { invoice: PayableInvoice; onDone: () => void }) {
  const { t, te } = useLocale();
  const pay = usePayBandwidthInvoice();
  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<PaymentFormValues>({ resolver: zodResolver(paymentFormSchema), defaultValues: initial(invoice) });
  const errorOf = (key: keyof PaymentFormValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? te(message) : undefined;
  };
  const [receivedAmount, vatAmount, discount] = watch(['receivedAmount', 'vatAmount', 'discount']);

  const due = invoice.total - (Number(receivedAmount) || 0) + (Number(vatAmount) || 0) - (Number(discount) || 0);

  const submit = (form: PaymentFormValues) => {
    pay.mutate(
      { rid: invoice.requisitionId, ...form },
      {
        onSuccess: () => {
          toast.success(t('admin.bandwidth.payment.updated', 'Payment updated'));
          onDone();
        },
        onError: (err) => {
          applyServerErrors(err, API_FIELDS, setError);
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-base font-bold flex items-center gap-2">
          <Wallet className="h-4 w-4 text-primary" /> {t('admin.bandwidth.payment.title', 'Receive payment')}
        </DialogTitle>
        <DialogDescription className="text-xs">
          {t('admin.bandwidth.payment.desc', 'Invoice {no}{client}. Enter the total amount received so far.', {
            no: invoice.requisitionId,
            client: invoice.clientName ? ` · ${invoice.clientName}` : '',
          })}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-3 pt-1">
        <div className="p-3 rounded-xl bg-muted/20 border border-border/50 text-xs flex justify-between">
          <span className="text-muted-foreground">{t('admin.bandwidth.invoiceForm.invoiceTotal', 'Invoice total')}</span>
          <span className="font-mono font-bold text-foreground">{formatBdtWithSymbol(invoice.total)}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="pay-received" className="text-xs font-semibold">{t('admin.bandwidth.payment.receivedAmount', 'Received amount *')}</Label>
            <Input id="pay-received" type="number" min="0" step="any" {...register('receivedAmount')} className="h-9 text-xs font-mono" aria-invalid={Boolean(errors.receivedAmount) || undefined} />
            <FieldError message={errorOf('receivedAmount')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-date" className="text-xs font-semibold">{t('admin.bandwidth.payment.paymentDate', 'Payment date')}</Label>
            <Input id="pay-date" type="date" {...register('paymentDate')} className="h-9 text-xs" aria-invalid={Boolean(errors.paymentDate) || undefined} />
            <FieldError message={errorOf('paymentDate')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-discount" className="text-xs font-semibold">{t('admin.bandwidth.shared.discount', 'Discount')}</Label>
            <Input id="pay-discount" type="number" min="0" step="any" {...register('discount')} className="h-9 text-xs font-mono" aria-invalid={Boolean(errors.discount) || undefined} />
            <FieldError message={errorOf('discount')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-vat" className="text-xs font-semibold">{t('admin.bandwidth.payment.vatAmount', 'VAT amount')}</Label>
            <Input id="pay-vat" type="number" min="0" step="any" {...register('vatAmount')} className="h-9 text-xs font-mono" aria-invalid={Boolean(errors.vatAmount) || undefined} />
            <FieldError message={errorOf('vatAmount')} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('admin.bandwidth.payment.method', 'Method')}</Label>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <OptionSelect value={field.value} onChange={field.onChange} invalid={Boolean(errors.paymentMethod)} options={SELL_PAYMENT_METHODS.map((m) => ({ value: m.value, label: paymentMethodLabel(t, m.value, m.label) }))} placeholder={t('admin.bandwidth.payment.selectMethod', 'Select method')} />
              )}
            />
            <FieldError message={errorOf('paymentMethod')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-by" className="text-xs font-semibold">{t('admin.bandwidth.shared.paidBy', 'Paid by')}</Label>
            <Input id="pay-by" {...register('paidBy')} className="h-9 text-xs" aria-invalid={Boolean(errors.paidBy) || undefined} />
            <FieldError message={errorOf('paidBy')} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="pay-recv-by" className="text-xs font-semibold">{t('admin.bandwidth.shared.receivedBy', 'Received by')}</Label>
            <Input id="pay-recv-by" {...register('receivedBy')} className="h-9 text-xs" aria-invalid={Boolean(errors.receivedBy) || undefined} />
            <FieldError message={errorOf('receivedBy')} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="pay-note" className="text-xs font-semibold">{t('admin.bandwidth.payment.note', 'Note')}</Label>
            <Textarea id="pay-note" rows={2} {...register('description')} className="text-xs" aria-invalid={Boolean(errors.description) || undefined} />
            <FieldError message={errorOf('description')} />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-muted/20 border border-border/50 text-xs flex justify-between">
          <span className="text-muted-foreground">{t('admin.bandwidth.payment.balanceAfter', 'Balance due after this')}</span>
          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{formatBdtWithSymbol(Math.max(0, due))}</span>
        </div>

        <DialogFooter className="pt-1">
          <Button type="button" variant="outline" size="sm" onClick={onDone} className="text-xs">{t('common.cancel', 'Cancel')}</Button>
          <Button type="submit" size="sm" disabled={pay.isPending} className="text-xs font-semibold">
            {pay.isPending ? t('admin.bandwidth.shared.saving', 'Saving…') : t('admin.bandwidth.payment.save', 'Save payment')}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
