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
import { EmptyState } from '@/components/shared/EmptyState';
import { FormPageSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatBdtWithSymbol } from '@/lib/format';
import { useLocale, useTranslations } from '@/i18n/locale-context';
import { useBandwidthItems } from '../hooks/useBandwidthCatalog';
import {
  useBandwidthClientOptions,
  useBandwidthInvoice,
  useCreateBandwidthInvoice,
  useUpdateBandwidthInvoice,
  type InvoiceInput,
} from '../hooks/useBandwidthSell';
import type { BandwidthInvoice } from '../types';
import { applyServerErrors, isoDay } from '../utils';
import { invoiceHeaderSchema, type InvoiceHeaderValues } from '../schemas';
import { LineItemsEditor, lineTotal, newLine, type LineDraft } from './LineItemsEditor';
import { FieldError, OptionSelect } from './OptionSelect';

interface InvoiceFormDialogProps {
  open: boolean;
  /** requisition_id of the invoice to edit; null = create */
  rid: string | null;
  onOpenChange: (open: boolean) => void;
}

/** Create / edit a bandwidth sales invoice (POST / PUT /v1/bandwidth/invoices). */
export function InvoiceFormDialog({ open, rid, onOpenChange }: InvoiceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-6 border-border/80 shadow-[var(--shadow-md)]">
        {open ? rid ? <EditInvoice rid={rid} onDone={() => onOpenChange(false)} /> : <InvoiceForm invoice={null} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditInvoice({ rid, onDone }: { rid: string; onDone: () => void }) {
  const t = useTranslations();
  const { data, isLoading, isError, refetch } = useBandwidthInvoice(rid);
  if (isLoading) return <FormPageSkeleton />;
  if (isError || !data) {
    return <EmptyState variant="error" title={t('admin.bandwidth.invoiceForm.loadFailed', 'Could not load the invoice')} actionLabel={t('admin.customers.list.retry', 'Retry')} onAction={() => refetch()} />;
  }
  return <InvoiceForm key={rid} invoice={data} onDone={onDone} />;
}

const API_FIELDS: Record<string, keyof InvoiceHeaderValues> = {
  client_id: 'clientId',
  requisition_date: 'requisitionDate',
  deadline: 'deadline',
  remarks: 'remarks',
};

function InvoiceForm({ invoice, onDone }: { invoice: BandwidthInvoice | null; onDone: () => void }) {
  const { t, te } = useLocale();
  const clients = useBandwidthClientOptions();
  const catalog = useBandwidthItems();
  const create = useCreateBandwidthInvoice();
  const update = useUpdateBandwidthInvoice();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<InvoiceHeaderValues>({
    resolver: zodResolver(invoiceHeaderSchema),
    defaultValues: {
    clientId: invoice?.clientId ? String(invoice.clientId) : '',
    requisitionDate: invoice?.requisitionDate || isoDay(),
    deadline: invoice?.deadline ?? '',
    remarks: invoice?.remarks ?? '',
    },
  });
  const [lines, setLines] = useState<LineDraft[]>(() =>
    invoice?.lines.length
      ? invoice.lines.map((l) =>
          newLine({
            id: l.id,
            itemId: l.itemId,
            itemName: l.itemName,
            description: l.description,
            qty: String(l.qty),
            rate: String(l.rate),
            fromDate: l.fromDate,
            toDate: l.toDate,
          }),
        )
      : [newLine()],
  );
  /** Server errors of the line items (`items.{i}.{field}`) — the header fields live in the form. */
  const [lineErrors, setLineErrors] = useState<Record<string, string>>({});
  const errorOf = (key: keyof InvoiceHeaderValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? te(message) : undefined;
  };
  const pending = create.isPending || update.isPending;
  const total = lines.reduce((s, l) => s + lineTotal(l, false), 0);

  const clientOptions = (clients.data ?? []).map((c) => ({ value: String(c.id), label: c.customerName }));
  if (invoice?.clientId && !clientOptions.some((o) => o.value === String(invoice.clientId))) {
    clientOptions.unshift({ value: String(invoice.clientId), label: invoice.clientName || `#${invoice.clientId}` });
  }

  const submit = (header: InvoiceHeaderValues) => {
    setLineErrors({});
    const input: InvoiceInput = { ...header, lines };
    const callbacks = {
      onSuccess: () => {
        toast.success(invoice ? t('admin.bandwidth.invoiceForm.updated', 'Invoice updated') : t('admin.bandwidth.invoiceForm.saved', 'Invoice saved'));
        onDone();
      },
      onError: (err: unknown) => setLineErrors(applyServerErrors(err, API_FIELDS, setError)),
    };
    if (invoice) update.mutate({ ...input, rid: invoice.requisitionId }, callbacks);
    else create.mutate(input, callbacks);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-base font-bold flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" /> {invoice ? t('admin.bandwidth.invoiceForm.editTitle', 'Edit invoice {no}', { no: invoice.requisitionId }) : t('admin.bandwidth.invoiceForm.newTitle', 'New sales invoice')}
        </DialogTitle>
        <DialogDescription className="text-xs">
          {invoice
            ? t('admin.bandwidth.invoiceForm.editDesc', 'Recorded payments are kept; the due amount is recomputed from the new total.')
            : t('admin.bandwidth.invoiceForm.newDesc', 'Invoice total = Σ qty × rate of the lines.')}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 pt-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label className="text-xs font-semibold">{t('admin.bandwidth.invoiceForm.client', 'Client *')}</Label>
            <Controller
              control={control}
              name="clientId"
              render={({ field: f }) => (
                <OptionSelect
                  value={f.value}
                  onChange={f.onChange}
                  options={clientOptions}
                  placeholder={clients.isLoading ? t('admin.bandwidth.invoiceForm.loadingClients', 'Loading clients…') : t('admin.bandwidth.invoiceForm.selectClient', 'Select client')}
                  invalid={Boolean(errors.clientId)}
                />
              )}
            />
            <FieldError message={errorOf('clientId')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-date" className="text-xs font-semibold">{t('admin.bandwidth.invoiceForm.invoiceDate', 'Invoice date')}</Label>
            <Input id="inv-date" type="date" {...register('requisitionDate')} className="text-xs h-9" />
            <FieldError message={errorOf('requisitionDate')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-deadline" className="text-xs font-semibold">{t('admin.bandwidth.shared.dueDate', 'Due date')}</Label>
            <Input id="inv-deadline" type="date" {...register('deadline')} className="text-xs h-9" />
            <FieldError message={errorOf('deadline')} />
          </div>
        </div>

        <LineItemsEditor lines={lines} onChange={setLines} catalog={catalog.data ?? []} catalogLoading={catalog.isLoading} errors={lineErrors} />

        <div className="space-y-1.5">
          <Label htmlFor="inv-remarks" className="text-xs font-semibold">{t('admin.bandwidth.shared.remarks', 'Remarks')}</Label>
          <Textarea id="inv-remarks" rows={2} {...register('remarks')} className="text-xs" maxLength={1000} />
          <FieldError message={errorOf('remarks')} />
        </div>

        <div className="flex justify-end p-3 rounded-xl bg-muted/20 border border-border/50 text-xs">
          <span className="text-muted-foreground">
            {t('admin.bandwidth.invoiceForm.invoiceTotal', 'Invoice total')} <span className="font-mono font-bold text-foreground">{formatBdtWithSymbol(total)}</span>
          </span>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onDone} className="text-xs">{t('common.cancel', 'Cancel')}</Button>
          <Button type="submit" size="sm" disabled={pending} className="text-xs font-semibold">
            {pending ? t('admin.bandwidth.shared.saving', 'Saving…') : invoice ? t('admin.bandwidth.invoiceForm.save', 'Save invoice') : t('admin.bandwidth.invoiceForm.create', 'Create invoice')}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
