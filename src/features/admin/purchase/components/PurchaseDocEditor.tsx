'use client';

import { useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { FileCheck2, Plus, Receipt, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, TableSkeleton } from '@/components/shared';
import { formatBdtWithSymbol } from '@/lib/format/currency';
import { num } from '@/lib/api/case';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { idParam } from '@/features/admin/inventory/api';
import { useInventoryItemOptions } from '@/features/admin/inventory/hooks/use-inventory-items';
import { useUnitOptions } from '@/features/admin/inventory/hooks/use-inventory-units';
import { useSupplierOptions } from '@/features/admin/inventory/hooks/use-suppliers';
import { OptionSelect } from '@/features/admin/inventory/shared/OptionSelect';
import { FieldError, fieldError } from '@/features/admin/inventory/shared/form-utils';
import { todayYmd } from '@/features/admin/inventory/shared/table-utils';
import { useLocale, useTranslations } from '@/i18n/locale-context';
import { purchaseDocSchema, type PurchaseDocValues, type PurchaseLineValues } from '../schemas/purchase.schema';
import type { PurchaseDoc, PurchaseDocKind, PurchaseDocPayload } from '../api';
import { usePurchaseDoc, useSavePurchaseDoc } from '../hooks/use-purchase-docs';

interface PurchaseDocEditorProps {
  kind: PurchaseDocKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** requisition_id of the document to edit; null = create. */
  docId: string | null;
}

const newLine = (): PurchaseLineValues => ({
  lineId: '',
  itemId: '',
  qty: '1',
  rate: '',
  unitId: '',
  vendorId: '',
  description: '',
});

type Translate = ReturnType<typeof useTranslations>;

const kindLabel = (t: Translate, kind: PurchaseDocKind) =>
  kind === 'bill' ? t('admin.purchase.editor.kindBill', 'Purchase Bill') : t('admin.purchase.editor.kindRequisition', 'Requisition');

/** Multi-line requisition / purchase-bill editor (create + edit). */
export function PurchaseDocEditor({ kind, open, onOpenChange, docId }: PurchaseDocEditorProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        {open ? <EditorBody kind={kind} docId={docId} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditorBody({ kind, docId, onDone }: { kind: PurchaseDocKind; docId: string | null; onDone: () => void }) {
  const t = useTranslations();
  const detail = usePurchaseDoc(kind, docId);
  if (docId && detail.isLoading) {
    return (
      <div className="py-4">
        <TableSkeleton rows={4} />
      </div>
    );
  }
  if (docId && (detail.isError || !detail.data)) {
    return (
      <EmptyState variant="error"
        title={kind === 'bill' ? t('admin.purchase.editor.loadFailedBill', 'Failed to load purchase bill') : t('admin.purchase.editor.loadFailedRequisition', 'Failed to load requisition')}
        description={errorMessage(detail.error)}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => detail.refetch()}
      />
    );
  }
  return <DocForm key={docId ?? 'new'} kind={kind} doc={docId ? (detail.data ?? null) : null} onDone={onDone} />;
}

function DocForm({ kind, doc, onDone }: { kind: PurchaseDocKind; doc: PurchaseDoc | null; onDone: () => void }) {
  const { t, te } = useLocale();
  const label = kindLabel(t, kind);
  const isEdit = doc !== null;
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<PurchaseDocValues>({
    resolver: zodResolver(purchaseDocSchema),
    defaultValues: {
      requisitionDate: doc?.requisitionDate.slice(0, 10) || todayYmd(),
      deadline: doc?.deadline.slice(0, 10) ?? '',
      remarks: doc?.remarks ?? '',
      lines:
        doc && doc.lines.length > 0
          ? doc.lines.map((l) => ({
              lineId: l.id,
              itemId: l.itemId,
              qty: String(l.qty),
              rate: String(l.rate),
              unitId: l.unitId ?? '',
              vendorId: l.vendorId ?? '',
              description: l.description,
            }))
          : [newLine()],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const requisitionDate = useWatch({ control, name: 'requisitionDate' });
  const lines = useWatch({ control, name: 'lines' });

  const itemsQuery = useInventoryItemOptions();
  const unitsQuery = useUnitOptions();
  const suppliersQuery = useSupplierOptions();
  const save = useSavePurchaseDoc(kind);
  const err = save.error;
  /** Client rule (translated) first, then the backend's validation message for the same key. */
  const shown = (message: string | undefined, apiKey: string) => (message ? te(message) : fieldError(err, apiKey));
  const lineError = (i: number, field: keyof PurchaseLineValues, apiKey: string) =>
    shown(errors.lines?.[i]?.[field]?.message, `items.${i}.${apiKey}`);

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);
  const itemOptions = useMemo(
    () => items.map((i) => ({ value: i.id, label: [i.itemName, i.subcategory || i.category].filter(Boolean).join(' · ') })),
    [items],
  );
  const unitOptions = useMemo(() => (unitsQuery.data ?? []).map((u) => ({ value: u.id, label: u.name })), [unitsQuery.data]);
  const vendorOptions = useMemo(
    () => (suppliersQuery.data ?? []).map((v) => ({ value: v.id, label: v.companyName })),
    [suppliersQuery.data],
  );

  const lineAmount = (i: number) => num(lines[i]?.qty ?? '') * num(lines[i]?.rate ?? '');
  const total = lines.reduce((acc, l) => acc + num(l.qty) * num(l.rate), 0);

  /** Picking an item pre-fills an empty rate with the item's catalogue price. */
  const selectItem = (i: number, itemId: string) => {
    const item = items.find((x) => x.id === itemId);
    if (getValues(`lines.${i}.rate`) === '' && item && item.unitPrice > 0) setValue(`lines.${i}.rate`, String(item.unitPrice));
  };

  const onSave = ({ requisitionDate, deadline, remarks, lines }: PurchaseDocValues) => {
    const body: PurchaseDocPayload = {
      requisition_date: requisitionDate || undefined,
      deadline: deadline || undefined,
      remarks: remarks.trim() || undefined,
      items: lines.map((l) => ({
        id: l.lineId ? idParam(l.lineId) : undefined,
        item_id: idParam(l.itemId),
        qty: num(l.qty),
        rate: num(l.rate),
        unit_id: idParam(l.unitId) ?? null,
        vendor_id: idParam(l.vendorId) ?? null,
        description: l.description.trim() || undefined,
      })),
    };
    save.mutate(
      { rid: doc?.requisitionId, body },
      {
        onSuccess: (saved) => {
          const ref = saved.requisitionId || doc?.requisitionId || '';
          toast.success(
            (isEdit
              ? t('admin.purchase.editor.updated', '{label} {ref} updated', { label, ref })
              : t('admin.purchase.editor.created', '{label} {ref} created', { label, ref })
            ).replace(/\s+/g, ' '),
          );
          onDone();
        },
      },
    );
  };

  const Icon = kind === 'bill' ? Receipt : FileCheck2;

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          {isEdit
            ? t('admin.purchase.editor.editTitle', 'Edit {label} {id}', { label, id: doc.requisitionId })
            : t('admin.purchase.editor.newTitle', 'New {label}', { label })}
        </DialogTitle>
        <DialogDescription>
          {kind === 'bill'
            ? t('admin.purchase.editor.descBill', 'Record an approved purchase from one or more vendors. Payments are recorded separately.')
            : t('admin.purchase.editor.descRequisition', 'Request items for purchase. Approving the requisition moves it to purchase bills.')}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="doc-date">{kind === 'bill' ? t('admin.purchase.editor.billDate', 'Bill Date') : t('admin.purchase.editor.requisitionDate', 'Requisition Date')}</Label>
            <Input
              id="doc-date"
              type="date"
              {...register('requisitionDate')}
              className="font-mono"
              aria-invalid={Boolean(shown(errors.requisitionDate?.message, 'requisition_date')) || undefined}
            />
            <FieldError message={shown(errors.requisitionDate?.message, 'requisition_date')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-deadline">{t('admin.purchase.editor.deadline', 'Deadline')}</Label>
            <Input
              id="doc-deadline"
              type="date"
              min={requisitionDate || undefined}
              {...register('deadline')}
              className="font-mono"
              aria-invalid={Boolean(shown(errors.deadline?.message, 'deadline')) || undefined}
            />
            <FieldError message={shown(errors.deadline?.message, 'deadline')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-remarks">{t('admin.purchase.editor.remarks', 'Remarks')}</Label>
            <Input
              id="doc-remarks"
              {...register('remarks')}
              aria-invalid={Boolean(shown(errors.remarks?.message, 'remarks')) || undefined}
            />
            <FieldError message={shown(errors.remarks?.message, 'remarks')} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>{t('admin.purchase.editor.lineItems', 'Line Items *')}</Label>
            <Button type="button" variant="outline" size="sm" className="h-8" onClick={() => append(newLine())}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {t('admin.purchase.editor.addLine', 'Add Line')}
            </Button>
          </div>
          <FieldError message={shown(errors.lines?.message ?? errors.lines?.root?.message, 'items')} />

          <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
            {fields.map((l, i) => (
              <div key={l.id} className="space-y-2 rounded-lg border border-border/60 bg-card/60 p-3">
                <div className="grid grid-cols-12 items-start gap-2">
                  <div className="col-span-12 space-y-1 sm:col-span-5">
                    <Controller
                      control={control}
                      name={`lines.${i}.itemId`}
                      render={({ field }) => (
                        <OptionSelect
                          value={field.value}
                          onChange={(v) => {
                            field.onChange(v);
                            selectItem(i, v);
                          }}
                          options={itemOptions}
                          placeholder={itemsQuery.isLoading ? t('admin.purchase.editor.loadingItems', 'Loading items…') : t('admin.purchase.editor.selectItem', 'Select item')}
                          disabled={itemsQuery.isLoading}
                          invalid={Boolean(lineError(i, 'itemId', 'item_id'))}
                          className="h-9"
                        />
                      )}
                    />
                    <FieldError message={lineError(i, 'itemId', 'item_id')} />
                  </div>
                  <div className="col-span-4 space-y-1 sm:col-span-2">
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={t('admin.purchase.editor.quantity', 'Quantity')}
                      placeholder={t('admin.purchase.editor.qty', 'Qty')}
                      {...register(`lines.${i}.qty`)}
                      aria-invalid={Boolean(lineError(i, 'qty', 'qty')) || undefined}
                      className="h-9"
                    />
                    <FieldError message={lineError(i, 'qty', 'qty')} />
                  </div>
                  <div className="col-span-4 space-y-1 sm:col-span-2">
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={t('admin.purchase.editor.rate', 'Rate')}
                      placeholder={t('admin.purchase.editor.rate', 'Rate')}
                      {...register(`lines.${i}.rate`)}
                      aria-invalid={Boolean(lineError(i, 'rate', 'rate')) || undefined}
                      className="h-9"
                    />
                    <FieldError message={lineError(i, 'rate', 'rate')} />
                  </div>
                  <div className="col-span-3 flex h-9 items-center justify-end text-sm font-semibold tabular-nums text-foreground sm:col-span-2">
                    {formatBdtWithSymbol(lineAmount(i))}
                  </div>
                  <div className="col-span-1 flex h-9 items-center justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-rose-500 hover:text-rose-500"
                      aria-label={t('admin.purchase.editor.removeLine', 'Remove line')}
                      disabled={fields.length === 1}
                      onClick={() => remove(i)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-6 space-y-1 sm:col-span-3">
                    <Controller
                      control={control}
                      name={`lines.${i}.unitId`}
                      render={({ field }) => (
                        <OptionSelect
                          value={field.value}
                          onChange={field.onChange}
                          options={unitOptions}
                          noneLabel={t('admin.purchase.editor.noUnit', 'No unit')}
                          disabled={unitsQuery.isLoading}
                          className="h-9 text-xs"
                        />
                      )}
                    />
                    <FieldError message={lineError(i, 'unitId', 'unit_id')} />
                  </div>
                  <div className="col-span-6 space-y-1 sm:col-span-4">
                    <Controller
                      control={control}
                      name={`lines.${i}.vendorId`}
                      render={({ field }) => (
                        <OptionSelect
                          value={field.value}
                          onChange={field.onChange}
                          options={vendorOptions}
                          noneLabel={t('admin.purchase.editor.noVendor', 'No vendor')}
                          disabled={suppliersQuery.isLoading}
                          className="h-9 text-xs"
                        />
                      )}
                    />
                    <FieldError message={lineError(i, 'vendorId', 'vendor_id')} />
                  </div>
                  <div className="col-span-12 space-y-1 sm:col-span-5">
                    <Input
                      aria-label={t('admin.purchase.editor.description', 'Description')}
                      placeholder={t('admin.purchase.editor.descriptionOptional', 'Description (optional)')}
                      {...register(`lines.${i}.description`)}
                      className="h-9 text-xs"
                    />
                    <FieldError message={lineError(i, 'description', 'description')} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border/60 pt-3">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {fields.length === 1
              ? t('admin.purchase.editor.lineTotalOne', '{n} line · Total', { n: fields.length })
              : t('admin.purchase.editor.lineTotalMany', '{n} lines · Total', { n: fields.length })}
          </span>
          <span className="text-xl font-bold tabular-nums text-foreground">{formatBdtWithSymbol(total)}</span>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending
            ? t('admin.purchase.editor.saving', 'Saving…')
            : isEdit
              ? t('admin.purchase.editor.saveChanges', 'Save Changes')
              : kind === 'bill'
                ? t('admin.purchase.editor.recordBill', 'Record Bill')
                : t('admin.purchase.editor.submitRequisition', 'Submit Requisition')}
        </Button>
      </DialogFooter>
    </form>
  );
}
