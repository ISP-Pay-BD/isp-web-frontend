'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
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
import { fieldErrors, fromCents, planSchema, type PlanFormValues } from '../schemas/guest.schema';
import { useSavePlan } from '../hooks/useGuestWifi';
import type { GuestPlan } from '../types';

export function planToForm(p: GuestPlan | null): PlanFormValues {
  return {
    name: p?.name ?? '',
    durationMinutes: String(p?.durationMinutes ?? 60),
    dataLimitMb: p?.dataLimitMb ? String(p.dataLimitMb) : '',
    price: p ? fromCents(p.priceCents) : '10',
    downKbps: p?.downKbps ? String(p.downKbps) : '',
    upKbps: p?.upKbps ? String(p.upKbps) : '',
    active: p?.active ?? true,
    sortOrder: p ? String(p.sortOrder) : '',
  };
}

const FIELDS: {
  key: keyof PlanFormValues;
  label: string;
  fallback: string;
  mode: 'numeric' | 'decimal' | 'text';
}[] = [
  { key: 'name', label: 'admin.guestWifi.plans.fieldName', fallback: 'Name *', mode: 'text' },
  {
    key: 'price',
    label: 'admin.guestWifi.plans.fieldPrice',
    fallback: 'Price (BDT) *',
    mode: 'decimal',
  },
  {
    key: 'durationMinutes',
    label: 'admin.guestWifi.plans.fieldDuration',
    fallback: 'Length (minutes) *',
    mode: 'numeric',
  },
  {
    key: 'dataLimitMb',
    label: 'admin.guestWifi.plans.fieldData',
    fallback: 'Data cap MB (empty = unlimited)',
    mode: 'numeric',
  },
  {
    key: 'downKbps',
    label: 'admin.guestWifi.plans.fieldDown',
    fallback: 'Download kbps (empty = spot default)',
    mode: 'numeric',
  },
  {
    key: 'upKbps',
    label: 'admin.guestWifi.plans.fieldUp',
    fallback: 'Upload kbps (empty = spot default)',
    mode: 'numeric',
  },
  {
    key: 'sortOrder',
    label: 'admin.guestWifi.plans.fieldSort',
    fallback: 'Order on the page',
    mode: 'numeric',
  },
];

export function PlanFormDialog({
  open,
  onOpenChange,
  plan,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plan: GuestPlan | null;
}) {
  const { t, te } = useLocale();
  const save = useSavePlan();
  const [v, setV] = useState<PlanFormValues>(() => planToForm(plan));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(planToForm(plan));
      setErrors({});
    }
  }, [open, plan]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = planSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await save.mutateAsync({ id: plan?.id, values: parsed.data });
      toast.success(
        plan
          ? t('admin.guestWifi.plans.updated', 'Plan updated')
          : t('admin.guestWifi.plans.created', 'Plan created'),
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
            {plan
              ? t('admin.guestWifi.plans.editTitle', 'Edit plan')
              : t('admin.guestWifi.plans.addTitle', 'Add plan')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div
                key={f.key}
                className={f.key === 'name' ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}
              >
                <Label htmlFor={`plan-${f.key}`}>{t(f.label, f.fallback)}</Label>
                <Input
                  id={`plan-${f.key}`}
                  inputMode={f.mode}
                  value={String(v[f.key])}
                  onChange={(e) => setV((p) => ({ ...p, [f.key]: e.target.value }))}
                />
                {errors[f.key] ? (
                  <p className="text-destructive text-xs">{te(errors[f.key])}</p>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="plan-active">{t('admin.guestWifi.plans.fieldActive', 'On sale')}</Label>
            <Switch
              id="plan-active"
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
