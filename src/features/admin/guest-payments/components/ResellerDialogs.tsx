'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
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
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { taka } from '@/features/admin/guest-wifi/types';
import {
  useAssignBatch,
  useCreateResellerPayout,
  useResellerLedger,
  useSaveReseller,
} from '../hooks/useGuestPayments';
import {
  resellerToForm,
  validateAssign,
  validateReseller,
  validateResellerPayout,
  when,
  type ResellerForm,
  type ResellerPayoutForm,
} from '../lib';
import type { Reseller, ResellerPayoutMethod, VoucherBatchStats } from '../types';

const NONE = '__none__';

function FieldError({ msg }: { msg?: string }) {
  const { te } = useLocale();
  return msg ? <p className="text-destructive text-xs">{te(msg)}</p> : null;
}

export function ResellerDialog({
  open,
  onOpenChange,
  reseller,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  reseller: Reseller | null;
}) {
  const { t } = useLocale();
  const save = useSaveReseller();
  const [v, setV] = useState<ResellerForm>(() => resellerToForm(reseller));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(resellerToForm(reseller));
      setErrors({});
    }
  }, [open, reseller]);

  const set = (k: keyof ResellerForm, value: string | boolean) =>
    setV((p) => ({ ...p, [k]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateReseller(v);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await save.mutateAsync({ id: reseller?.id, values: v });
      toast.success(
        reseller
          ? t('admin.guestPay.resellers.updated', 'Reseller updated')
          : t('admin.guestPay.resellers.created', 'Reseller added'),
      );
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {reseller
              ? t('admin.guestPay.resellers.editTitle', 'Edit reseller')
              : t('admin.guestPay.resellers.addTitle', 'Add reseller')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="rs-name">
              {t('admin.guestPay.resellers.fieldName', 'Shop name *')}
            </Label>
            <Input id="rs-name" value={v.name} onChange={(e) => set('name', e.target.value)} />
            <FieldError msg={errors.name} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rs-phone">{t('admin.guestPay.resellers.fieldPhone', 'Mobile')}</Label>
              <Input
                id="rs-phone"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={v.phone}
                onChange={(e) => set('phone', e.target.value)}
              />
              <FieldError msg={errors.phone} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rs-pct">
                {t('admin.guestPay.resellers.fieldPercent', 'Commission % *')}
              </Label>
              <Input
                id="rs-pct"
                inputMode="decimal"
                value={v.commissionPercent}
                onChange={(e) => set('commissionPercent', e.target.value)}
              />
              <FieldError msg={errors.commissionPercent} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rs-address">
              {t('admin.guestPay.resellers.fieldAddress', 'Address')}
            </Label>
            <Input
              id="rs-address"
              value={v.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rs-notes">{t('admin.guestPay.resellers.fieldNotes', 'Notes')}</Label>
            <Input id="rs-notes" value={v.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="rs-active">{t('admin.guestPay.resellers.fieldActive', 'Active')}</Label>
            <Switch
              id="rs-active"
              checked={v.active}
              onCheckedChange={(x) => set('active', x === true)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AssignBatchDialog({
  batch,
  resellers,
  onOpenChange,
}: {
  batch: VoucherBatchStats | null;
  resellers: Reseller[];
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useLocale();
  const assign = useAssignBatch();
  const [resellerId, setResellerId] = useState('');
  const [percent, setPercent] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (batch) {
      setResellerId(batch.resellerId ? String(batch.resellerId) : '');
      setPercent(batch.commissionPercent != null ? String(batch.commissionPercent) : '');
      setErrors({});
    }
  }, [batch]);

  const items = [
    { value: NONE, label: t('admin.guestPay.batches.noReseller', 'Nobody (ISP sells it)') },
    ...resellers
      .filter((r) => r.active || String(r.id) === resellerId)
      .map((r) => ({ value: String(r.id), label: `${r.name} · ${r.commissionPercent}%` })),
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!batch) return;
    const errs = validateAssign(resellerId, percent);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await assign.mutateAsync({ batchId: batch.batchId, resellerId, percent });
      toast.success(t('admin.guestPay.batches.saved', 'Batch updated'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={batch !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            {t('admin.guestPay.batches.assignTitle', 'Give batch {batch} to a shop', {
              batch: batch?.batchId ?? '',
            })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestPay.batches.assignHint',
              'The shop earns its commission each time one of these vouchers is used.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="ab-reseller">{t('admin.guestPay.batches.reseller', 'Reseller')}</Label>
            <Select
              value={resellerId || NONE}
              onValueChange={(x) => setResellerId(x && x !== NONE ? String(x) : '')}
              items={items}
            >
              <SelectTrigger id="ab-reseller">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {items.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {resellerId ? (
            <div className="space-y-1.5">
              <Label htmlFor="ab-pct">
                {t('admin.guestPay.batches.percent', 'Commission % (empty = the shop’s own)')}
              </Label>
              <Input
                id="ab-pct"
                inputMode="decimal"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
              <FieldError msg={errors.percent} />
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={assign.isPending}>
              {t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResellerPayoutDialog({
  reseller,
  onOpenChange,
}: {
  reseller: Reseller | null;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useLocale();
  const create = useCreateResellerPayout();
  const [v, setV] = useState<ResellerPayoutForm>({ amount: '', method: 'cash', note: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (reseller) {
      setV({ amount: String(Math.max(0, reseller.balanceCents) / 100), method: 'cash', note: '' });
      setErrors({});
    }
  }, [reseller]);

  const methods: { value: ResellerPayoutMethod; label: string }[] = [
    { value: 'cash', label: t('admin.guestPay.payouts.cash', 'Cash') },
    { value: 'bkash', label: 'bKash' },
    { value: 'bank', label: t('admin.guestPay.payouts.bank', 'Bank') },
    { value: 'other', label: t('admin.guestPay.payouts.other', 'Other') },
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reseller) return;
    const errs = validateResellerPayout(v, reseller.balanceCents);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await create.mutateAsync({ resellerId: reseller.id, values: v });
      toast.success(
        t('admin.guestPay.payouts.created', 'Payout created. Mark it paid once the money is sent.'),
      );
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={reseller !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            {t('admin.guestPay.payouts.createTitle', 'Pay commission to {name}', {
              name: reseller?.name ?? '',
            })}
          </DialogTitle>
          <DialogDescription>
            {t('admin.guestPay.payouts.balance', 'Balance: {amount}', {
              amount: taka(reseller?.balanceCents ?? 0),
            })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rp-amount">
                {t('admin.guestPay.payouts.amount', 'Amount (BDT) *')}
              </Label>
              <Input
                id="rp-amount"
                inputMode="decimal"
                value={v.amount}
                onChange={(e) => setV((p) => ({ ...p, amount: e.target.value }))}
              />
              <FieldError msg={errors.amount} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rp-method">{t('admin.guestPay.payouts.method', 'Method')}</Label>
              <Select
                value={v.method}
                onValueChange={(x) =>
                  setV((p) => ({
                    ...p,
                    method: methods.find((m) => m.value === x)?.value ?? 'cash',
                  }))
                }
                items={methods}
              >
                <SelectTrigger id="rp-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {methods.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rp-note">{t('admin.guestPay.payouts.note', 'Note')}</Label>
            <Input
              id="rp-note"
              value={v.note}
              onChange={(e) => setV((p) => ({ ...p, note: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {t('admin.guestPay.payouts.create', 'Create payout')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResellerLedgerDialog({
  reseller,
  onOpenChange,
}: {
  reseller: Reseller | null;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useLocale();
  const ledger = useResellerLedger(reseller?.id ?? null);
  const kindLabel = (k: string) =>
    k === 'commission'
      ? t('admin.guestPay.ledger.commission', 'Commission')
      : k === 'payout'
        ? t('admin.guestPay.ledger.payout', 'Payout')
        : k === 'payout_back'
          ? t('admin.guestPay.ledger.payoutBack', 'Payout cancelled')
          : t('admin.guestPay.ledger.adjustment', 'Adjustment');

  return (
    <Dialog open={reseller !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>
            {t('admin.guestPay.ledger.title', '{name}: commission ledger', {
              name: reseller?.name ?? '',
            })}
          </DialogTitle>
          <DialogDescription>
            {t('admin.guestPay.payouts.balance', 'Balance: {amount}', {
              amount: taka(reseller?.balanceCents ?? 0),
            })}
          </DialogDescription>
        </DialogHeader>
        {ledger.isLoading ? (
          <p className="text-muted-foreground text-sm">{t('admin.guestPay.loading', 'Loading…')}</p>
        ) : (ledger.data ?? []).length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t('admin.guestPay.ledger.empty', 'Nothing booked yet.')}
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {(ledger.data ?? []).map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0">
                  <span className="block text-sm">{kindLabel(row.kind)}</span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {when(row.createdAt)}
                    {row.note ? ` · ${row.note}` : ''}
                  </span>
                </span>
                <span
                  className={
                    row.amountCents < 0
                      ? 'font-mono text-sm text-red-600 dark:text-red-400'
                      : 'font-mono text-sm text-emerald-700 dark:text-emerald-400'
                  }
                >
                  {row.amountCents < 0 ? '−' : '+'}
                  {taka(Math.abs(row.amountCents))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
