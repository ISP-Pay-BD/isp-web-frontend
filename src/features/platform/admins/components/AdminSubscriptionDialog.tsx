'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import {
  PAID_VIA_OPTIONS,
  QUICK_EXPIRY,
  adminSubscriptionSchema,
  toDateTimeLocal,
  toSubscriptionPayload,
  type AdminSubscriptionValues,
} from '../schemas/admin.schema';
import { useAdminPackageOptions, useUpdateAdminSubscription } from '../hooks/use-admin-management';

function localDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const selectCls = 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm';

export interface SubscriptionTarget {
  id: string;
  name: string;
  packageId: number | string | null;
  lastRenewed?: string | null;
  willExpire: string | null;
  trialEndsAt: string | null;
}

/** Manual subscription update — PHP `Admin::adminsubscription` / `updateSubscription` (Admin.php:1036,1208). */
export function AdminSubscriptionDialog({ target, onClose }: { target: SubscriptionTarget | null; onClose: () => void }) {
  const { t } = useLocale();
  return (
    <Dialog open={Boolean(target)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{t('platform.admins.sub.title', 'Update subscription')}</DialogTitle>
          <DialogDescription>
            {target ? t('platform.admins.sub.desc', 'Set the package and dates for {name}.', { name: target.name }) : null}
          </DialogDescription>
        </DialogHeader>
        {target ? <SubscriptionForm target={target} onDone={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function SubscriptionForm({ target, onDone }: { target: SubscriptionTarget; onDone: () => void }) {
  const { t, te } = useLocale();
  const packages = useAdminPackageOptions();
  const save = useUpdateAdminSubscription();
  const [now] = useState(() => localDateTime(new Date()));
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminSubscriptionValues>({
    resolver: zodResolver(adminSubscriptionSchema),
    defaultValues: {
      packageId: target.packageId ? String(target.packageId) : '',
      lastRenewed: toDateTimeLocal(target.lastRenewed) || now,
      willExpire: toDateTimeLocal(target.willExpire),
      subscriptionMode: target.trialEndsAt ? 'trial' : 'fixed',
      trialEndsAt: toDateTimeLocal(target.trialEndsAt),
      amount: '',
      paidVia: 'Manual',
    },
  });
  const mode = watch('subscriptionMode');

  const applyQuick = ({ days, mode: nextMode }: (typeof QUICK_EXPIRY)[number]) => {
    const end = new Date(Date.now() + days * 86_400_000);
    end.setHours(23, 59, 0, 0);
    const value = localDateTime(end);
    setValue('lastRenewed', localDateTime(new Date()));
    setValue('willExpire', value);
    setValue('subscriptionMode', nextMode);
    if (nextMode === 'trial') setValue('trialEndsAt', value);
  };

  const onSubmit = async (values: AdminSubscriptionValues) => {
    try {
      await save.mutateAsync({ id: target.id, body: toSubscriptionPayload(values) });
      toast.success(t('platform.admins.sub.saved', 'Subscription updated'));
      onDone();
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  const err = (m?: string) => (m ? <p className="text-destructive text-xs">{te(m)}</p> : null);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label htmlFor="sub-package">{t('platform.admins.sub.package', 'Package *')}</Label>
        <select id="sub-package" className={selectCls} {...register('packageId')}>
          <option value="">{packages.isLoading ? t('common.loading', 'Loading...') : t('platform.admins.sub.pickPackage', 'Select a package')}</option>
          {(packages.data?.items ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {p.planType}
            </option>
          ))}
        </select>
        {err(errors.packageId?.message)}
      </div>
      <div className="flex flex-wrap gap-2">
        {QUICK_EXPIRY.map((q) => (
          <Button key={q.key} type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => applyQuick(q)}>
            {t(`platform.admins.sub.quick.${q.key}`, q.label)}
          </Button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sub-renewed">{t('platform.admins.sub.lastRenewed', 'Renewed on *')}</Label>
          <Input id="sub-renewed" type="datetime-local" {...register('lastRenewed')} />
          {err(errors.lastRenewed?.message)}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sub-expire">{t('platform.admins.sub.willExpire', 'Expires on *')}</Label>
          <Input id="sub-expire" type="datetime-local" {...register('willExpire')} />
          {err(errors.willExpire?.message)}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sub-mode">{t('platform.admins.sub.mode', 'Subscription mode')}</Label>
          <select id="sub-mode" className={selectCls} {...register('subscriptionMode')}>
            <option value="fixed">{t('platform.admins.sub.modeFixed', 'Paid')}</option>
            <option value="trial">{t('platform.admins.sub.modeTrial', 'Trial')}</option>
          </select>
        </div>
        {mode === 'trial' ? (
          <div className="space-y-1.5">
            <Label htmlFor="sub-trial">{t('platform.admins.sub.trialEnds', 'Trial ends on')}</Label>
            <Input id="sub-trial" type="datetime-local" {...register('trialEndsAt')} />
            {err(errors.trialEndsAt?.message)}
          </div>
        ) : null}
      </div>
      {mode === 'fixed' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sub-amount">{t('platform.admins.sub.amount', 'Payment amount (৳)')}</Label>
            <Input
              id="sub-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder={t('platform.admins.sub.amountHint', 'Blank = package price')}
              {...register('amount')}
            />
            {err(errors.amount?.message)}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sub-via">{t('platform.admins.sub.paidVia', 'Paid via')}</Label>
            <select id="sub-via" className={selectCls} {...register('paidVia')}>
              {PAID_VIA_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('platform.admins.form.saving', 'Saving…') : t('common.save', 'Save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
