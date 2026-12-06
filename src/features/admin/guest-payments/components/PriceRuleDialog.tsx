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
import { cn } from '@/lib/utils';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import type { GuestPlan } from '@/features/admin/guest-wifi/types';
import { useSaveRule } from '../hooks/useGuestPayments';
import { ruleToForm, validateRule, WEEKDAYS, type RuleForm } from '../lib';
import type { PriceRule } from '../types';
import { useDayLabels } from './dayLabels';

const ALL = '__all__';

export function PriceRuleDialog({
  open,
  onOpenChange,
  rule,
  plans,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rule: PriceRule | null;
  plans: GuestPlan[];
}) {
  const { t, te } = useLocale();
  const dayLabel = useDayLabels();
  const save = useSaveRule();
  const [v, setV] = useState<RuleForm>(() => ruleToForm(rule));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(ruleToForm(rule));
      setErrors({});
    }
  }, [open, rule]);

  const set = <K extends keyof RuleForm>(k: K, value: RuleForm[K]) =>
    setV((p) => ({ ...p, [k]: value }));
  const toggleDay = (d: number) =>
    set('days', v.days.includes(d) ? v.days.filter((x) => x !== d) : [...v.days, d].sort());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateRule(v);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await save.mutateAsync({ id: rule?.id, values: v });
      toast.success(
        rule
          ? t('admin.guestPay.rules.updated', 'Price rule updated')
          : t('admin.guestPay.rules.created', 'Price rule created'),
      );
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const err = (k: string) =>
    errors[k] ? <p className="text-destructive text-xs">{te(errors[k])}</p> : null;

  const planItems = [
    { value: ALL, label: t('admin.guestPay.rules.allPlans', 'Every plan') },
    ...plans.map((p) => ({ value: String(p.id), label: p.name })),
  ];
  const modeItems = [
    { value: 'multiplier', label: t('admin.guestPay.rules.modeMultiplier', 'Multiply the price') },
    { value: 'fixed', label: t('admin.guestPay.rules.modeFixed', 'Fixed price') },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>
            {rule
              ? t('admin.guestPay.rules.editTitle', 'Edit price rule')
              : t('admin.guestPay.rules.addTitle', 'Add price rule')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestPay.rules.hint',
              'Times are Bangladesh time. Same start and end means all day. A window like 22:00–02:00 runs past midnight.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="pr-name">{t('admin.guestPay.rules.fieldName', 'Name *')}</Label>
            <Input id="pr-name" value={v.name} onChange={(e) => set('name', e.target.value)} />
            {err('name')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-plan">{t('admin.guestPay.rules.fieldPlan', 'Plan')}</Label>
            <Select
              value={v.planId || ALL}
              onValueChange={(x) => set('planId', x && x !== ALL ? String(x) : '')}
              items={planItems}
            >
              <SelectTrigger id="pr-plan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {planItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('admin.guestPay.rules.fieldDays', 'Days')}</Label>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={v.days.includes(d)}
                  onClick={() => toggleDay(d)}
                  className={cn(
                    'h-8 rounded-md border px-2.5 text-xs font-medium transition-colors',
                    v.days.includes(d)
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {dayLabel(d)}
                </button>
              ))}
            </div>
            {err('days')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pr-from">{t('admin.guestPay.rules.fieldFrom', 'From')}</Label>
              <Input
                id="pr-from"
                type="time"
                value={v.startTime}
                onChange={(e) => set('startTime', e.target.value)}
              />
              {err('startTime')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr-to">{t('admin.guestPay.rules.fieldTo', 'To')}</Label>
              <Input
                id="pr-to"
                type="time"
                value={v.endTime}
                onChange={(e) => set('endTime', e.target.value)}
              />
              {err('endTime')}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pr-mode">{t('admin.guestPay.rules.fieldMode', 'Price change')}</Label>
              <Select
                value={v.mode}
                onValueChange={(x) => set('mode', x === 'fixed' ? 'fixed' : 'multiplier')}
                items={modeItems}
              >
                <SelectTrigger id="pr-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {modeItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {v.mode === 'multiplier' ? (
              <div className="space-y-1.5">
                <Label htmlFor="pr-mult">
                  {t('admin.guestPay.rules.fieldMultiplier', 'Multiplier (1.5 = 50% more)')}
                </Label>
                <Input
                  id="pr-mult"
                  inputMode="decimal"
                  value={v.multiplier}
                  onChange={(e) => set('multiplier', e.target.value)}
                />
                {err('multiplier')}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="pr-fixed">
                  {t('admin.guestPay.rules.fieldFixed', 'Price (BDT)')}
                </Label>
                <Input
                  id="pr-fixed"
                  inputMode="decimal"
                  value={v.fixedPrice}
                  onChange={(e) => set('fixedPrice', e.target.value)}
                />
                {err('fixedPrice')}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-priority">
              {t('admin.guestPay.rules.fieldPriority', 'Priority (higher wins when rules overlap)')}
            </Label>
            <Input
              id="pr-priority"
              inputMode="numeric"
              value={v.priority}
              onChange={(e) => set('priority', e.target.value)}
            />
            {err('priority')}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="pr-active">{t('admin.guestPay.rules.fieldActive', 'Rule is on')}</Label>
            <Switch
              id="pr-active"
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
