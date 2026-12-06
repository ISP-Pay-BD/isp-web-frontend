'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { http } from '@/lib/api/client';
import { useTranslations } from '@/i18n/locale-context';
import { customerPaymentKeys } from './use-customer-payments';
import { toManualInvoiceBody, toPatchBody, toPaymentDetails, type PaymentDetails } from '../lib/payment-admin';
import type { PaymentEditValues } from '../schemas/payment-edit.schema';
import type { ManualInvoiceValues } from '../schemas/manual-invoice.schema';

const detailsKey = (id: string) => [...customerPaymentKeys.all, 'details', id] as const;

function useInvalidateLedger() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: customerPaymentKeys.all });
    qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    qc.invalidateQueries({ queryKey: ['admin', 'reports'] });
  };
}

/** GET /v1/payments/{id} — full detail for the edit page. */
export function usePaymentDetails(id: string) {
  return useQuery<PaymentDetails>({
    queryKey: detailsKey(id),
    queryFn: async ({ signal }) => toPaymentDetails(await http.get<unknown>(`/v1/payments/${id}`, undefined, signal)),
    enabled: Boolean(id),
  });
}

/** PATCH /v1/payments/{id}. */
export function useUpdatePayment(id: string) {
  const t = useTranslations();
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (values: PaymentEditValues) => http.patch<unknown>(`/v1/payments/${id}`, toPatchBody(values)),
    meta: { silent: true },
    onSuccess: () => {
      invalidate();
      toast.success(t('admin.customerPayments.edit.saved', 'Payment updated'));
    },
  });
}

/** DELETE /v1/payments/{id}. */
export function useDeletePayment() {
  const t = useTranslations();
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (id: string) => http.delete<unknown>(`/v1/payments/${id}`),
    onSuccess: () => {
      invalidate();
      toast.success(t('admin.customerPayments.delete.done', 'Payment deleted'));
    },
  });
}

/** DELETE /v1/payments {ids} — the backend rejects the whole batch if one id is out of scope. */
export function useBulkDeletePayments() {
  const t = useTranslations();
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await http.delete<{ deleted_count?: number }>('/v1/payments', undefined, { ids: ids.map(Number) });
      return Number(res?.deleted_count ?? ids.length);
    },
    onSuccess: (n) => {
      invalidate();
      toast.success(t('admin.customerPayments.delete.bulkDone', '{n} payment(s) deleted', { n }));
    },
  });
}

/** POST /v1/payments/manual-invoice — a pending invoice the customer can pay later. */
export function useCreateManualInvoice() {
  const t = useTranslations();
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (values: ManualInvoiceValues) => http.post<{ id?: number }>('/v1/payments/manual-invoice', toManualInvoiceBody(values)),
    meta: { silent: true },
    onSuccess: () => {
      invalidate();
      toast.success(t('admin.customerPayments.manualInvoice.created', 'Manual invoice created'));
    },
  });
}
