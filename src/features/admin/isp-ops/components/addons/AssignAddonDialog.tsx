'use client';

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { todayYmd } from '@/features/admin/accounting/shared/table-utils';
import { formatBdtWithSymbol } from '@/lib/format';
import { useAddons, useSaveAddonSubscription } from '../../hooks/use-catalog';
import { CatalogCustomerPicker } from '../CatalogCustomerPicker';
import { addonAssignSchema, type AddonAssignValues } from '../../schemas/billing-ops.schema';
import { billingLabel } from './addon-helpers';

export function AssignAddonDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t, te } = useLocale();
  const save = useSaveAddonSubscription();
  const activeAddons = useAddons({ page: 1, pageSize: 100, filters: { active: 1 } });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddonAssignValues>({
    resolver: zodResolver(addonAssignSchema),
    defaultValues: { customer: [], addonId: '', startDate: todayYmd(), endDate: '' },
  });
  const errorOf = (key: keyof AddonAssignValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? (
      <p className="text-destructive text-xs">{te(message)}</p>
    ) : null;
  };

  useEffect(() => {
    if (!open) return;
    reset({ customer: [], addonId: '', startDate: todayYmd(), endDate: '' });
  }, [open, reset]);

  const addons = activeAddons.data?.items ?? [];
  const submit = ({ customer, addonId, startDate, endDate }: AddonAssignValues) =>
    save.mutate(
      {
        body: {
          customer_id: Number(customer[0]?.id),
          addon_id: Number(addonId),
          start_date: startDate,
          end_date: endDate || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success(t('admin.ops.addons.assigned', 'Add-on assigned'));
          onOpenChange(false);
        },
        onError: (err) => handleApiError(err),
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="text-primary h-5 w-5" />{' '}
            {t('admin.ops.addons.assignTitle', 'Assign Add-on to Customer')}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t(
              'admin.ops.addons.assignDesc',
              "The add-on's current price is recorded on the subscription.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <Controller
              control={control}
              name="customer"
              render={({ field }) => (
                <CatalogCustomerPicker selected={field.value} onChange={field.onChange} />
              )}
            />
            {errorOf('customer')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="add-on" className="text-xs font-semibold">
              {t('admin.ops.addons.fieldAddon', 'Add-on *')}
            </Label>
            <Controller
              control={control}
              name="addonId"
              render={({ field }) => (
                <Select
                  value={field.value || null}
                  onValueChange={(v) => v && field.onChange(String(v))}
                >
                  <SelectTrigger
                    id="add-on"
                    className="h-9 text-xs"
                    aria-invalid={Boolean(errors.addonId) || undefined}
                  >
                    <SelectValue>
                      {(v: string | null) => {
                        const a = addons.find((x) => x.id === v);
                        return a
                          ? `${a.name} · ${formatBdtWithSymbol(a.price)}`
                          : activeAddons.isLoading
                            ? t('admin.ops.addons.loadingAddons', 'Loading add-ons…')
                            : t('admin.ops.addons.selectAddon', 'Select add-on');
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {addons.map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">
                        {a.name} · {formatBdtWithSymbol(a.price)} ({billingLabel(t, a.billingType)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errorOf('addonId')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-start" className="text-xs font-semibold">
                {t('admin.ops.addons.startDate', 'Start Date')}
              </Label>
              <Input
                id="sub-start"
                type="date"
                {...register('startDate')}
                aria-invalid={Boolean(errors.startDate) || undefined}
                className="h-9 text-xs"
              />
              {errorOf('startDate')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-end" className="text-xs font-semibold">
                {t('admin.ops.addons.endDate', 'End Date')}
              </Label>
              <Input
                id="sub-end"
                type="date"
                {...register('endDate')}
                aria-invalid={Boolean(errors.endDate) || undefined}
                className="h-9 text-xs"
              />
              {errorOf('endDate')}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending} className="text-xs font-semibold">
              {t('admin.ops.addons.assign', 'Assign')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
