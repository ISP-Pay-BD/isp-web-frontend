'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { salaryPaymentEditSchema, type SalaryPaymentEditValues } from '../schemas';
import { useUpdateSalaryPayment } from '../hooks/use-salaries';
import type { SalaryPaymentItem } from '../types';
import type { HrMeta } from '../../shared/types';
import { applyServerErrors } from '../../shared/form-errors';
import { hrStatusLabel, monthLabel } from '../../shared/labels';
import { useLocale } from '@/i18n/locale-context';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SalaryEditModalProps {
  payment: SalaryPaymentItem;
  meta: HrMeta;
  onClose: () => void;
}

const SERVER_KEYS: Record<string, string> = { paid_via: 'paidVia', method_trx: 'methodTrx' };

/** Edit a recorded salary payment (PHP `EmployeePayment::update`). Mount only while editing. */
export function SalaryEditModal({ payment, meta, onClose }: SalaryEditModalProps) {
  const { t, te } = useLocale();
  const update = useUpdateSalaryPayment();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SalaryPaymentEditValues>({
    resolver: zodResolver(salaryPaymentEditSchema),
    defaultValues: {
      month: payment.month,
      year: payment.year,
      amount: payment.amount,
      status: payment.status,
      paidVia: meta.paidVia.includes(payment.paidVia) ? payment.paidVia : '',
      methodTrx: payment.methodTrx,
    },
  });
  const month = watch('month');
  const status = watch('status');
  const paidVia = watch('paidVia');

  const onSubmit = async (values: SalaryPaymentEditValues) => {
    try {
      await update.mutateAsync({ id: payment.id, values });
      toast.success(t('admin.hr.salaryEdit.saved', 'Salary payment updated'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError, SERVER_KEYS, t('admin.hr.common.wentWrong', 'Something went wrong. Please try again.'));
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('admin.hr.salaryEdit.title', 'Edit Salary Payment')}</DialogTitle>
          <DialogDescription>
            {t('admin.hr.salaryEdit.desc', 'Voucher {voucher} for {name}.', {
              voucher: payment.invoice || `#${payment.id}`,
              name: payment.employeeName || `#${payment.employeeId}`,
            })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="editMonth">{t('admin.hr.salaryForm.month', 'Salary Month *')}</Label>
              <Select
                items={Object.fromEntries(meta.months.map((m) => [m, monthLabel(t, m)]))}
                value={month || null}
                onValueChange={(v) => v && setValue('month', String(v), { shouldValidate: true })}
              >
                <SelectTrigger id="editMonth" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {meta.months.map((m) => (
                    <SelectItem key={m} value={m}>
                      {monthLabel(t, m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.month && <p className="text-destructive text-xs">{te(errors.month.message ?? '')}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="editYear">{t('admin.hr.salaryForm.year', 'Year *')}</Label>
              <Input id="editYear" type="number" {...register('year', { valueAsNumber: true })} />
              {errors.year && <p className="text-destructive text-xs">{te(errors.year.message ?? '')}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="editAmount">{t('admin.hr.salaryForm.amount', 'Net Payable (৳) *')}</Label>
              <Input id="editAmount" type="number" step="any" min={0} {...register('amount', { valueAsNumber: true })} />
              {errors.amount && <p className="text-destructive text-xs">{te(errors.amount.message ?? '')}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="editStatus">{t('admin.hr.salaryForm.status', 'Status *')}</Label>
              <Select
                items={Object.fromEntries(meta.paymentStatuses.map((st) => [st, hrStatusLabel(t, st)]))}
                value={status}
                onValueChange={(v) => v && setValue('status', v as SalaryPaymentEditValues['status'], { shouldValidate: true })}
              >
                <SelectTrigger id="editStatus" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {meta.paymentStatuses.map((st) => (
                    <SelectItem key={st} value={st}>
                      {hrStatusLabel(t, st)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="editPaidVia">
                {t('admin.hr.salaryForm.method', 'Payment Method')}
                {status === 'successful' ? ' *' : ''}
              </Label>
              <Select
                items={Object.fromEntries(meta.paidVia.map((p) => [p, p]))}
                value={paidVia || null}
                onValueChange={(v) => v && setValue('paidVia', String(v), { shouldValidate: true })}
              >
                <SelectTrigger id="editPaidVia" className="w-full">
                  <SelectValue placeholder={t('admin.hr.salaryForm.selectMethod', 'Select method')} />
                </SelectTrigger>
                <SelectContent>
                  {meta.paidVia.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.paidVia && <p className="text-destructive text-xs">{te(errors.paidVia.message ?? '')}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="editMethodTrx">{t('admin.hr.salaryForm.trxRef', 'Transaction Ref')}</Label>
              <Input id="editMethodTrx" {...register('methodTrx')} />
              {errors.methodTrx && <p className="text-destructive text-xs">{te(errors.methodTrx.message ?? '')}</p>}
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('admin.hr.salaryEdit.saving', 'Saving…') : t('admin.hr.salaryEdit.save', 'Save changes')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
