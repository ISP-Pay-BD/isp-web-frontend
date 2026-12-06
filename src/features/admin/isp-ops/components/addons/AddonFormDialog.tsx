'use client';

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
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
import { useSaveCatalogItem } from '../../hooks/use-catalog';
import { ADDON_CATEGORIES, type Addon, type AddonCategory } from '../../catalog.types';
import { addonFormSchema, type AddonFormValues } from '../../schemas/billing-ops.schema';
import { billingLabel, categoryLabel, toForm } from './addon-helpers';

export function AddonFormDialog({
  addon,
  open,
  onOpenChange,
}: {
  addon: Addon | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t, te } = useLocale();
  const save = useSaveCatalogItem('addons');
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AddonFormValues>({
    resolver: zodResolver(addonFormSchema),
    defaultValues: toForm(addon),
  });
  useEffect(() => {
    if (open) reset(toForm(addon));
  }, [open, addon, reset]);
  const errorOf = (key: keyof AddonFormValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? (
      <p className="text-destructive text-xs">{te(message)}</p>
    ) : null;
  };

  const onSubmit = (v: AddonFormValues) =>
    save.mutate(
      {
        id: addon?.id,
        body: {
          name: v.name,
          category: v.category,
          price: Number(v.price),
          billing_type: v.billing_type,
          description: v.description,
          active: v.active,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            addon
              ? t('admin.ops.addons.toastUpdated', 'Add-on updated')
              : t('admin.ops.addons.toastCreated', 'Add-on "{name}" created', { name: v.name }),
          );
          onOpenChange(false);
        },
        onError: (err) => handleApiError(err, setError),
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="text-primary h-5 w-5" />{' '}
            {addon
              ? t('admin.ops.addons.formEditTitle', 'Edit Add-on Product')
              : t('admin.ops.addons.formNewTitle', 'Create New Add-on Product')}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t('admin.ops.addons.formDesc', 'Sellable OTT, IPTV, static IP or hardware add-on.')}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="addon-name" className="text-muted-foreground text-xs font-semibold">
              {t('admin.ops.addons.fieldTitle', 'Add-on Title *')}
            </Label>
            <Input
              id="addon-name"
              className="h-9 text-xs"
              {...register('name')}
              aria-invalid={Boolean(errors.name) || undefined}
            />
            {errorOf('name')}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="category" className="text-muted-foreground text-xs font-semibold">
                {t('admin.ops.addons.fieldCategory', 'Category *')}
              </Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v && field.onChange(v as AddonCategory)}
                  >
                    <SelectTrigger id="category" className="h-9 text-xs">
                      <SelectValue>
                        {(v: string | null) => categoryLabel(t, (v ?? 'other') as AddonCategory)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="text-xs">
                      {ADDON_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {categoryLabel(t, c)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addon-price" className="text-muted-foreground text-xs font-semibold">
                {t('admin.ops.addons.fieldPrice', 'Price (BDT) *')}
              </Label>
              <Input
                id="addon-price"
                type="number"
                min={0}
                step="0.01"
                className="h-9 font-mono text-xs"
                {...register('price')}
                aria-invalid={Boolean(errors.price) || undefined}
              />
              {errorOf('price')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="billing" className="text-muted-foreground text-xs font-semibold">
                {t('admin.ops.addons.fieldBilling', 'Billing *')}
              </Label>
              <Controller
                control={control}
                name="billing_type"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) =>
                      v && field.onChange(v === 'one_time' ? 'one_time' : 'monthly')
                    }
                  >
                    <SelectTrigger id="billing" className="h-9 text-xs">
                      <SelectValue>
                        {(v: string | null) => billingLabel(t, v ?? 'monthly')}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="text-xs">
                      <SelectItem value="monthly">{billingLabel(t, 'monthly')}</SelectItem>
                      <SelectItem value="one_time">{billingLabel(t, 'one_time')}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="addon-desc" className="text-muted-foreground text-xs font-semibold">
              {t('admin.ops.addons.fieldDescription', 'Description')}
            </Label>
            <Input
              id="addon-desc"
              className="h-9 text-xs"
              {...register('description')}
              aria-invalid={Boolean(errors.description) || undefined}
            />
            {errorOf('description')}
          </div>
          <label className="text-muted-foreground flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="border-border text-primary focus:ring-primary rounded"
              {...register('active')}
            />
            {t('admin.ops.addons.fieldActive', 'Active — available for new customer subscriptions')}
          </label>
          <div className="border-border/60 flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending} className="text-xs font-semibold">
              {addon
                ? t('admin.ops.addons.saveChanges', 'Save Changes')
                : t('admin.ops.addons.createProduct', 'Create Add-on Product')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
