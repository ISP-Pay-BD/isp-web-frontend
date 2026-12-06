'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRightLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { usePops } from '@/features/admin/pop/hooks/use-pop';
import { useCustomerActions, usePackageOptions } from '../hooks/use-customers';
import {
  TRANSFER_TO_ADMIN,
  transferCustomersSchema,
  transferPopId,
  type TransferCustomersValues,
} from '../schemas/bulk.schema';

interface TransferCustomersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ids: string[];
  onDone?: () => void;
}

/** Bulk "Transfer to POP / Admin" (PHP `customer.transfer`) → POST /v1/customers/transfer. */
export function TransferCustomersDialog({ open, onOpenChange, ids, onDone }: TransferCustomersDialogProps) {
  const { t, te } = useLocale();
  const { transfer } = useCustomerActions();
  const pops = usePops({ page: 1, pageSize: 200, status: 'active' });
  const packages = usePackageOptions();
  const popItems = pops.data?.items ?? [];
  const packageItems = packages.data ?? [];

  const { handleSubmit, setValue, watch, reset, formState } = useForm<TransferCustomersValues>({
    resolver: zodResolver(transferCustomersSchema),
    defaultValues: { target: '', packageId: '' },
  });
  const target = watch('target');
  const packageId = watch('packageId');

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const targetLabels: Record<string, string> = {
    [TRANSFER_TO_ADMIN]: t('admin.customers.transfer.toAdmin', 'Admin (main account)'),
    ...Object.fromEntries(popItems.map((p) => [p.id, p.name])),
  };

  const onSubmit = (v: TransferCustomersValues) =>
    transfer.mutate(
      { ids, popId: transferPopId(v.target), packageId: v.packageId },
      {
        onSuccess: () => {
          onOpenChange(false);
          onDone?.();
        },
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" />
            {t('admin.customers.transfer.title', 'Transfer to POP / Admin')}
          </DialogTitle>
          <DialogDescription>
            {t('admin.customers.transfer.hint', 'Move {n} selected customer(s) to another POP or back to the admin, on a new package.', { n: ids.length })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="transferTarget" className="text-xs font-semibold">
              {t('admin.customers.transfer.target', 'Transfer to')}
            </Label>
            <Select items={targetLabels} value={target || null} onValueChange={(v) => setValue('target', String(v ?? ''), { shouldValidate: true })}>
              <SelectTrigger id="transferTarget" className="h-10 text-xs">
                <SelectValue placeholder={pops.isLoading ? t('admin.customers.transfer.loadingPops', 'Loading POPs…') : t('admin.customers.transfer.selectTarget', 'Select POP or admin')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TRANSFER_TO_ADMIN}>{targetLabels[TRANSFER_TO_ADMIN]}</SelectItem>
                {popItems.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formState.errors.target && <p className="text-destructive text-xs">{te(formState.errors.target.message ?? '')}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="transferPackage" className="text-xs font-semibold">
              {t('admin.customers.transfer.package', 'New package')}
            </Label>
            <Select
              items={Object.fromEntries(packageItems.map((p) => [p.id, p.name]))}
              value={packageId || null}
              onValueChange={(v) => setValue('packageId', String(v ?? ''), { shouldValidate: true })}
            >
              <SelectTrigger id="transferPackage" className="h-10 text-xs">
                <SelectValue placeholder={t('admin.customers.transfer.selectPackage', 'Select package')} />
              </SelectTrigger>
              <SelectContent>
                {packageItems.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formState.errors.packageId && <p className="text-destructive text-xs">{te(formState.errors.packageId.message ?? '')}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" size="sm" disabled={ids.length === 0 || transfer.isPending} className="gap-1">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              {transfer.isPending ? t('admin.customers.transfer.saving', 'Transferring…') : t('admin.customers.transfer.submit', 'Transfer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
