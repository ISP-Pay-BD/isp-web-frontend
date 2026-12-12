'use client';

import { Plus, Edit } from 'lucide-react';
import type {
  FieldErrors,
  UseFormHandleSubmit,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';
import type { PackageFormValues } from '../schemas/package.schema';
import type { IspPackage } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import type { CycleLabelMap, StatusLabelFn } from './package-helpers';

interface PackageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editPkg: IspPackage | null;
  register: UseFormRegister<PackageFormValues>;
  handleSubmit: UseFormHandleSubmit<PackageFormValues>;
  onSubmit: (values: PackageFormValues) => Promise<void>;
  setValue: UseFormSetValue<PackageFormValues>;
  /** Current `watch('pricing_type')` value, read by the page that owns the form. */
  pricingType: PackageFormValues['pricing_type'];
  /** Current `watch('status')` value, read by the page that owns the form. */
  status: PackageFormValues['status'];
  /** Current `watch('visibility')` value. */
  visibility: PackageFormValues['visibility'];
  errors: FieldErrors<PackageFormValues>;
  isSubmitting: boolean;
  cycleLabel: CycleLabelMap;
  statusLabel: StatusLabelFn;
}

/** Package create & edit dialog. The form itself lives in `usePackageFormDialog`. */
export function PackageFormDialog({
  open,
  onOpenChange,
  editPkg,
  register,
  handleSubmit,
  onSubmit,
  setValue,
  pricingType,
  status,
  visibility,
  errors,
  isSubmitting,
  cycleLabel,
  statusLabel,
}: PackageFormDialogProps) {
  const { t, te } = useLocale();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border/80 p-6 shadow-xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-base font-bold">
            <div className="bg-primary/10 text-primary rounded-lg p-2">
              {editPkg ? <Edit className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </div>
            {editPkg
              ? t('admin.packages.page.dialogEdit', 'Edit Internet Package')
              : t('admin.packages.page.dialogCreate', 'Create New Internet Package')}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t(
              'admin.packages.page.dialogDesc',
              'Bandwidth, price, billing cycle and the MikroTik profile applied to customers.',
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="package_name" className="text-xs font-semibold">
              {t('admin.packages.page.fieldName', 'Package Name')}
            </Label>
            <Input
              id="package_name"
              {...register('package_name')}
              className="h-9 text-xs shadow-xs"
            />
            {errors.package_name && (
              <p className="text-destructive text-xs">{te(errors.package_name.message ?? '')}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bandwidth" className="text-xs font-semibold">
                {t('admin.packages.page.fieldBandwidth', 'Bandwidth (Mbps)')}
              </Label>
              <Input
                id="bandwidth"
                {...register('bandwidth')}
                inputMode="numeric"
                className="h-9 font-mono text-xs shadow-xs"
              />
              {errors.bandwidth && (
                <p className="text-destructive text-xs">{te(errors.bandwidth.message ?? '')}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mikrotik_profile" className="text-xs font-semibold">
                {t('admin.packages.page.mikrotikProfile', 'MikroTik Profile')}
              </Label>
              <Input
                id="mikrotik_profile"
                {...register('mikrotik_profile')}
                className="h-9 font-mono text-xs shadow-xs"
              />
              {errors.mikrotik_profile && (
                <p className="text-destructive text-xs">
                  {te(errors.mikrotik_profile.message ?? '')}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-semibold">
                {t('admin.packages.page.fieldPrice', 'Price (৳)')}
              </Label>
              <Input
                id="price"
                {...register('price')}
                inputMode="decimal"
                className="h-9 font-mono text-xs shadow-xs"
              />
              {errors.price && (
                <p className="text-destructive text-xs">{te(errors.price.message ?? '')}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="selling_price" className="text-xs font-semibold">
                {t('admin.packages.page.fieldSellingPrice', 'Selling Price (৳, optional)')}
              </Label>
              <Input
                id="selling_price"
                {...register('selling_price')}
                inputMode="decimal"
                className="h-9 font-mono text-xs shadow-xs"
              />
              {errors.selling_price && (
                <p className="text-destructive text-xs">{te(errors.selling_price.message ?? '')}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="preview" className="text-xs font-semibold">
              {t('admin.packages.page.fieldPreview', 'Preview days (optional)')}
            </Label>
            <Input
              id="preview"
              {...register('preview')}
              inputMode="numeric"
              className="h-9 font-mono text-xs shadow-xs"
            />
            <p className="text-muted-foreground text-xs">
              {t(
                'admin.packages.page.previewHint',
                'Days a new customer on this package stays paid before the first bill. 0 = bill now; blank = the package period.',
              )}
            </p>
            {errors.preview && (
              <p className="text-destructive text-xs">{te(errors.preview.message ?? '')}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="billing-cycle" className="text-xs font-semibold">
                {t('admin.packages.page.billingCycle', 'Billing Cycle')}
              </Label>
              <Select
                value={pricingType}
                onValueChange={(v) =>
                  v && setValue('pricing_type', v as PackageFormValues['pricing_type'])
                }
                items={cycleLabel}
              >
                <SelectTrigger id="billing-cycle" className="h-9 w-full text-xs shadow-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">{cycleLabel.weekly}</SelectItem>
                  <SelectItem value="monthly">{cycleLabel.monthly}</SelectItem>
                  <SelectItem value="yearly">{cycleLabel.yearly}</SelectItem>
                </SelectContent>
              </Select>
              {errors.pricing_type && (
                <p className="text-destructive text-xs">{te(errors.pricing_type.message ?? '')}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs font-semibold">
                {t('admin.customers.list.statusLabel', 'Status')}
              </Label>
              <Select
                value={status}
                onValueChange={(v) => v && setValue('status', v as PackageFormValues['status'])}
                items={{ active: statusLabel('active'), inactive: statusLabel('inactive') }}
              >
                <SelectTrigger id="status" className="h-9 w-full text-xs shadow-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{statusLabel('active')}</SelectItem>
                  <SelectItem value="inactive">{statusLabel('inactive')}</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && (
                <p className="text-destructive text-xs">{te(errors.status.message ?? '')}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="visibility" className="text-xs font-semibold">
              {t('admin.packages.page.visibility', 'Customer Visibility')}
            </Label>
            <Select
              value={visibility}
              onValueChange={(v) =>
                v && setValue('visibility', v as PackageFormValues['visibility'])
              }
              items={{
                visible: t('admin.packages.page.visible', 'Visible to Customer'),
                hidden: t('admin.packages.page.hidden', 'Hidden from Customer'),
              }}
            >
              <SelectTrigger id="visibility" className="h-9 w-full text-xs shadow-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="visible">
                  {t('admin.packages.page.visible', 'Visible to Customer')}
                </SelectItem>
                <SelectItem value="hidden">
                  {t('admin.packages.page.hidden', 'Hidden from Customer')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground h-9 w-full text-xs font-semibold shadow-xs"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? t('admin.packages.page.saving', 'Saving…')
                : editPkg
                  ? t('admin.packages.page.saveChanges', 'Save Changes')
                  : t('admin.packages.page.create', 'Create Package')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
