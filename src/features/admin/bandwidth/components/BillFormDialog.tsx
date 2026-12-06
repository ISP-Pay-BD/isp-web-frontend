'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatBdtWithSymbol } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { useBandwidthItems, useBandwidthProviderOptions } from '../hooks/useBandwidthCatalog';
import { useCreateBandwidthBill, useUpdateBandwidthBill, type BillInput } from '../hooks/useBandwidthBills';
import { PURCHASE_PAYMENT_METHODS, type BandwidthPurchaseBill } from '../types';
import { applyServerErrors, isoDay, paidDueLabel, paymentMethodLabel } from '../utils';
import { billHeaderSchema, type BillHeaderValues } from '../schemas';
import { LineItemsEditor, lineTotal, newLine, type LineDraft } from './LineItemsEditor';
import { FieldError, OptionSelect } from './OptionSelect';

interface BillFormDialogProps {
  open: boolean;
  /** null = create */
  bill: BandwidthPurchaseBill | null;
  onOpenChange: (open: boolean) => void;
}

/** Create / edit a provider purchase bill (POST / PUT /v1/bandwidth/purchase-bills). */
export function BillFormDialog({ open, bill, onOpenChange }: BillFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-6 border-border/80 shadow-[var(--shadow-md)]">
        {open ? <BillForm key={bill?.id ?? 'new'} bill={bill} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

const API_FIELDS: Record<string, keyof BillHeaderValues> = {
  provider_id: 'providerId',
  invoice_number: 'invoiceNumber',
  billing_date: 'billingDate',
  payment_status: 'paymentStatus',
  discount: 'discount',
  paid_number: 'paidNumber',
  payment_method: 'paymentMethod',
  paid_by: 'paidBy',
  received_by: 'receivedBy',
  remarks: 'remarks',
};

function BillForm({ bill, onDone }: { bill: BandwidthPurchaseBill | null; onDone: () => void }) {
  const { t, te } = useLocale();
  const providers = useBandwidthProviderOptions();
  const catalog = useBandwidthItems();
  const create = useCreateBandwidthBill();
  const update = useUpdateBandwidthBill();
  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<BillHeaderValues>({
    resolver: zodResolver(billHeaderSchema),
    defaultValues: {
    providerId: bill ? String(bill.providerId) : '',
    invoiceNumber: bill?.invoiceNumber ?? '',
    billingDate: bill?.billingDate.slice(0, 10) || isoDay(),
    paymentStatus: bill?.paymentStatus ?? 'Due',
    discount: bill?.discount ? String(bill.discount) : '',
    paidNumber: bill?.paid ? String(bill.paid) : '',
    paymentMethod: bill?.paymentMethod ?? '',
    paidBy: bill?.paidBy ?? '',
    receivedBy: bill?.receivedBy ?? '',
    remarks: bill?.remarks ?? '',
    },
  });
  const [lines, setLines] = useState<LineDraft[]>(() =>
    bill?.items.length
      ? bill.items.map((l) =>
          newLine({
            itemId: l.itemId,
            itemName: l.item,
            description: l.description,
            unit: l.unit,
            qty: String(l.qty),
            rate: String(l.rate),
            vat: String(l.vat),
            fromDate: l.fromDate,
            toDate: l.toDate,
          }),
        )
      : [newLine()],
  );
  /** Server errors of the line items (`items.{i}.{field}`) — the header fields live in the form. */
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});
  const errorOf = (key: keyof BillHeaderValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? te(message) : undefined;
  };
  const paidNumber = watch('paidNumber');
  const discount = watch('discount');
  const pending = create.isPending || update.isPending;

  const grand = lines.reduce((s, l) => s + lineTotal(l, true), 0);
  const due = Math.max(0, grand - (Number(paidNumber) || 0) - (Number(discount) || 0));

  const providerOptions = (providers.data ?? []).map((p) => ({ value: String(p.id), label: p.companyName }));
  // Keep the bill's provider selectable even if it is beyond the first options page.
  if (bill && bill.providerId && !providerOptions.some((o) => o.value === String(bill.providerId))) {
    providerOptions.unshift({ value: String(bill.providerId), label: bill.providerName || `#${bill.providerId}` });
  }

  const submit = (header: BillHeaderValues) => {
    setLineErrors({});
    const input: BillInput = { ...header, lines };
    const callbacks = {
      onSuccess: () => {
        toast.success(bill ? t('admin.bandwidth.billForm.updated', 'Bill updated') : t('admin.bandwidth.billForm.saved', 'Bill saved'));
        onDone();
      },
      onError: (err: unknown) => setLineErrors(applyServerErrors(err, API_FIELDS, setError)),
    };
    if (bill) update.mutate({ ...input, id: bill.id }, callbacks);
    else create.mutate(input, callbacks);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-base font-bold flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" /> {bill ? t('admin.bandwidth.billForm.editTitle', 'Edit bill {no}', { no: bill.invoiceNumber }) : t('admin.bandwidth.billForm.newTitle', 'Record purchase bill')}
        </DialogTitle>
        <DialogDescription className="text-xs">
          {t('admin.bandwidth.billForm.desc', 'Bill total = Σ qty × rate + line VAT. Leave the invoice number blank to auto-generate it.')}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 pt-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label className="text-xs font-semibold">{t('admin.bandwidth.billForm.provider', 'Provider *')}</Label>
            <Controller
              control={control}
              name="providerId"
              render={({ field: f }) => (
                <OptionSelect
                  value={f.value}
                  onChange={f.onChange}
                  options={providerOptions}
                  placeholder={providers.isLoading ? t('admin.bandwidth.billForm.loadingProviders', 'Loading providers…') : t('admin.bandwidth.billForm.selectProvider', 'Select provider')}
                  invalid={Boolean(errors.providerId)}
                />
              )}
            />
            <FieldError message={errorOf('providerId')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bill-no" className="text-xs font-semibold">{t('admin.bandwidth.shared.invoiceNo', 'Invoice #')}</Label>
            <Input id="bill-no" {...register('invoiceNumber')} className="text-xs h-9 font-mono" placeholder={t('admin.bandwidth.billForm.auto', 'Auto')} />
            <FieldError message={errorOf('invoiceNumber')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bill-date" className="text-xs font-semibold">{t('admin.bandwidth.billForm.billingDate', 'Billing date')}</Label>
            <Input id="bill-date" type="date" {...register('billingDate')} className="text-xs h-9" />
            <FieldError message={errorOf('billingDate')} />
          </div>
        </div>

        <LineItemsEditor lines={lines} onChange={setLines} catalog={catalog.data ?? []} catalogLoading={catalog.isLoading} withVat errors={lineErrors} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('admin.bandwidth.billForm.paymentStatus', 'Payment status *')}</Label>
            <Controller
              control={control}
              name="paymentStatus"
              render={({ field: f }) => (
                <OptionSelect
                  value={f.value}
                  onChange={(v) => f.onChange(v === 'Paid' ? 'Paid' : 'Due')}
                  options={[
                    { value: 'Due', label: paidDueLabel(t, false) },
                    { value: 'Paid', label: paidDueLabel(t, true) },
                  ]}
                />
              )}
            />
            <FieldError message={errorOf('paymentStatus')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bill-paid" className="text-xs font-semibold">{t('admin.bandwidth.billForm.paidAmount', 'Paid amount')}</Label>
            <Input id="bill-paid" type="number" min="0" step="any" {...register('paidNumber')} className="text-xs h-9 font-mono" />
            <FieldError message={errorOf('paidNumber')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bill-discount" className="text-xs font-semibold">{t('admin.bandwidth.shared.discount', 'Discount')}</Label>
            <Input id="bill-discount" type="number" min="0" step="any" {...register('discount')} className="text-xs h-9 font-mono" />
            <FieldError message={errorOf('discount')} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('admin.bandwidth.shared.paymentMethod', 'Payment method')}</Label>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field: f }) => (
                <OptionSelect
                  value={f.value}
                  onChange={f.onChange}
                  emptyLabel="—"
                  options={PURCHASE_PAYMENT_METHODS.map((m) => ({ value: m, label: paymentMethodLabel(t, m) }))}
                />
              )}
            />
            <FieldError message={errorOf('paymentMethod')} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="bill-paid-by" className="text-xs font-semibold">{t('admin.bandwidth.shared.paidBy', 'Paid by')}</Label>
            <Input id="bill-paid-by" {...register('paidBy')} className="text-xs h-9" />
            <FieldError message={errorOf('paidBy')} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="bill-recv-by" className="text-xs font-semibold">{t('admin.bandwidth.shared.receivedBy', 'Received by')}</Label>
            <Input id="bill-recv-by" {...register('receivedBy')} className="text-xs h-9" />
            <FieldError message={errorOf('receivedBy')} />
          </div>
          <div className="col-span-2 sm:col-span-4 space-y-1.5">
            <Label htmlFor="bill-remarks" className="text-xs font-semibold">{t('admin.bandwidth.shared.remarks', 'Remarks')}</Label>
            <Textarea id="bill-remarks" rows={2} {...register('remarks')} className="text-xs" />
            <FieldError message={errorOf('remarks')} />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-x-6 gap-y-1 p-3 rounded-xl bg-muted/20 border border-border/50 text-xs">
          <span className="text-muted-foreground">
            {t('admin.bandwidth.billForm.billTotal', 'Bill total')} <span className="font-mono font-bold text-foreground">{formatBdtWithSymbol(grand)}</span>
          </span>
          <span className="text-muted-foreground">
            {t('admin.bandwidth.shared.due', 'Due')} <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{formatBdtWithSymbol(due)}</span>
          </span>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onDone} className="text-xs">{t('common.cancel', 'Cancel')}</Button>
          <Button type="submit" size="sm" disabled={pending} className="text-xs font-semibold">
            {pending ? t('admin.bandwidth.shared.saving', 'Saving…') : bill ? t('admin.bandwidth.billForm.save', 'Save bill') : t('admin.bandwidth.billForm.submit', 'Submit bill')}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
