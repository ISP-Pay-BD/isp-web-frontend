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
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { useSaveSubscriptionPlan } from '../hooks/useGuestPayments';
import {
  subscriptionPlanToForm,
  validateSubscriptionPlan,
  type SubscriptionPlanForm,
} from '../lib';
import type { SubscriptionPlan } from '../types';

export function SubscriptionPlanDialog({
  open,
  onOpenChange,
  plan,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plan: SubscriptionPlan | null;
}) {
  const { t, te } = useLocale();
  const save = useSaveSubscriptionPlan();
  const [v, setV] = useState<SubscriptionPlanForm>(() => subscriptionPlanToForm(plan));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(subscriptionPlanToForm(plan));
      setErrors({});
    }
  }, [open, plan]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateSubscriptionPlan(v);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await save.mutateAsync({ id: plan?.id, values: v });
      toast.success(
        plan
          ? t('admin.guestPay.subs.planUpdated', 'Subscription plan updated')
          : t('admin.guestPay.subs.planCreated', 'Subscription plan created'),
      );
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const field = (
    key: keyof SubscriptionPlanForm,
    label: string,
    mode: 'numeric' | 'decimal' | 'text',
    wide = false,
  ) => (
    <div key={key} className={wide ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
      <Label htmlFor={`sp-${key}`}>{label}</Label>
      <Input
        id={`sp-${key}`}
        inputMode={mode}
        value={String(v[key])}
        onChange={(e) => setV((p) => ({ ...p, [key]: e.target.value }))}
      />
      {errors[key] ? <p className="text-destructive text-xs">{te(errors[key])}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {plan
              ? t('admin.guestPay.subs.editPlan', 'Edit subscription plan')
              : t('admin.guestPay.subs.addPlan', 'Add subscription plan')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestPay.subs.planHint',
              'One phone number gets internet at every hotspot for these days.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            {field('name', t('admin.guestPay.subs.fieldName', 'Name *'), 'text', true)}
            {field('price', t('admin.guestPay.subs.fieldPrice', 'Price (BDT) *'), 'decimal')}
            {field('days', t('admin.guestPay.subs.fieldDays', 'Days *'), 'numeric')}
            {field(
              'downKbps',
              t('admin.guestPay.subs.fieldDown', 'Download kbps (empty = spot default)'),
              'numeric',
            )}
            {field(
              'upKbps',
              t('admin.guestPay.subs.fieldUp', 'Upload kbps (empty = spot default)'),
              'numeric',
            )}
            {field('sortOrder', t('admin.guestPay.subs.fieldSort', 'Order on the page'), 'numeric')}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="sp-active">{t('admin.guestPay.subs.fieldActive', 'On sale')}</Label>
            <Switch
              id="sp-active"
              checked={v.active}
              onCheckedChange={(x) => setV((p) => ({ ...p, active: x === true }))}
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
