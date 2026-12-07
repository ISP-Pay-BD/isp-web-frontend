'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { customerService, type ManualPaymentPayload, type PageParams } from '@/lib/api/services/customer.service';
import { customerKeys } from '@/features/customer/shared/hooks/use-customer-account';

/** GET /v1/customer/payment-fetch — server-paginated payment history. */
export function useCustomerPayments(params: PageParams) {
  return useQuery({
    queryKey: customerKeys.paymentsPage(params),
    queryFn: ({ signal }) => customerService.getPayments(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** POST /v1/customer/payments — records a manual payment as pending (staff verify it). */
export function useSubmitManualPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (payload: ManualPaymentPayload) => customerService.submitManualPayment(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.payments });
      queryClient.invalidateQueries({ queryKey: customerKeys.dashboard });
    },
  });
}

/** GET /v1/customer/json/invoice-print?invoice_id= — only settled payments have an invoice. */
export function useCustomerInvoice(id: string) {
  return useQuery({
    queryKey: customerKeys.invoice(id),
    queryFn: ({ signal }) => customerService.getInvoice(id, signal),
    enabled: Boolean(id),
  });
}

/**
 * GET /v1/customer/json/make-payment/{id} — a signed public pay link for the customer's OWN open invoice.
 * The public pay page 404s an unsigned link when the server requires signatures, so the portal asks for one.
 * Rejects (404) when the invoice is not the customer's or is not payable online.
 */
export async function fetchSignedPayLink(id: string): Promise<string> {
  const r = (await http.get<Record<string, unknown>>(`/v1/customer/json/make-payment/${encodeURIComponent(id)}`)) ?? {};
  const sig = typeof r.sig === 'string' ? r.sig : '';
  const base = `/payment/make-payment/${encodeURIComponent(id)}`;
  return sig ? `${base}?sig=${encodeURIComponent(sig)}` : base;
}
