import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { camel } from '@/features/admin/guest-wifi/types';
import {
  assignBody,
  payoutSettingsBody,
  resellerBody,
  resellerPayoutBody,
  ruleBody,
  subscriptionPlanBody,
  type PayoutSettingsForm,
  type ResellerForm,
  type ResellerPayoutForm,
  type RuleForm,
  type SubscriptionPlanForm,
} from '../lib';
import type {
  GuestSubscription,
  PayoutSettings,
  PayoutTransfer,
  PlanPriceNow,
  PriceRule,
  Reseller,
  ResellerLedgerRow,
  ResellerPayout,
  SubscriptionPlan,
  VoucherBatchStats,
} from '../types';

const BASE = '/v1/guest-wifi';

export const payKeys = {
  all: ['admin', 'guest-payments'] as const,
  rules: ['admin', 'guest-payments', 'rules'] as const,
  pricesNow: ['admin', 'guest-payments', 'prices-now'] as const,
  subPlans: ['admin', 'guest-payments', 'subscription-plans'] as const,
  subscriptions: (status: string, phone: string) =>
    ['admin', 'guest-payments', 'subscriptions', status, phone] as const,
  resellers: ['admin', 'guest-payments', 'resellers'] as const,
  batches: (resellerId?: number) =>
    ['admin', 'guest-payments', 'batches', resellerId ?? 0] as const,
  ledger: (id: number) => ['admin', 'guest-payments', 'ledger', id] as const,
  resellerPayouts: (status: string) =>
    ['admin', 'guest-payments', 'reseller-payouts', status] as const,
  payoutSettings: ['admin', 'guest-payments', 'payout-settings'] as const,
  transfers: (status: string) => ['admin', 'guest-payments', 'transfers', status] as const,
};

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

function useDone() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: payKeys.all });
    void qc.invalidateQueries({ queryKey: ['admin', 'guest-wifi'] });
  };
}

// ── price rules ────────────────────────────────────────────────────────

export function usePriceRules() {
  return useQuery({
    queryKey: payKeys.rules,
    queryFn: ({ signal }) => get<PriceRule[]>('/price-rules', undefined, signal),
  });
}

export function usePricesNow() {
  return useQuery({
    queryKey: payKeys.pricesNow,
    queryFn: ({ signal }) => get<PlanPriceNow[]>('/price-rules/now', undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useSaveRule() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: RuleForm }) =>
      camel<PriceRule>(
        id
          ? await http.put<unknown>(`${BASE}/price-rules/${id}`, ruleBody(values))
          : await http.post<unknown>(`${BASE}/price-rules`, ruleBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteRule() {
  const done = useDone();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/price-rules/${id}`),
    onSuccess: done,
  });
}

// ── subscriptions ──────────────────────────────────────────────────────

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: payKeys.subPlans,
    queryFn: ({ signal }) => get<SubscriptionPlan[]>('/subscription-plans', undefined, signal),
  });
}

export function useSaveSubscriptionPlan() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: SubscriptionPlanForm }) =>
      camel<SubscriptionPlan>(
        id
          ? await http.put<unknown>(
              `${BASE}/subscription-plans/${id}`,
              subscriptionPlanBody(values),
            )
          : await http.post<unknown>(`${BASE}/subscription-plans`, subscriptionPlanBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteSubscriptionPlan() {
  const done = useDone();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/subscription-plans/${id}`),
    onSuccess: done,
  });
}

export function useSubscriptions(status: string, phone: string) {
  return useQuery({
    queryKey: payKeys.subscriptions(status, phone),
    queryFn: ({ signal }) =>
      get<GuestSubscription[]>(
        '/subscriptions',
        { status: status || undefined, phone: phone.trim() || undefined },
        signal,
      ),
  });
}

// ── resellers ──────────────────────────────────────────────────────────

export function useResellers() {
  return useQuery({
    queryKey: payKeys.resellers,
    queryFn: ({ signal }) => get<Reseller[]>('/resellers', undefined, signal),
  });
}

export function useSaveReseller() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: ResellerForm }) =>
      camel<Reseller>(
        id
          ? await http.put<unknown>(`${BASE}/resellers/${id}`, resellerBody(values))
          : await http.post<unknown>(`${BASE}/resellers`, resellerBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteReseller() {
  const done = useDone();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/resellers/${id}`),
    onSuccess: done,
  });
}

export function useVoucherBatches(resellerId?: number) {
  return useQuery({
    queryKey: payKeys.batches(resellerId),
    queryFn: ({ signal }) =>
      get<VoucherBatchStats[]>('/reseller-batches', { reseller_id: resellerId }, signal),
  });
}

export function useAssignBatch() {
  const done = useDone();
  return useMutation({
    mutationFn: ({
      batchId,
      resellerId,
      percent,
    }: {
      batchId: string;
      resellerId: string;
      percent: string;
    }) =>
      http.put<unknown>(
        `${BASE}/reseller-batches/${encodeURIComponent(batchId)}`,
        assignBody(resellerId, percent),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useResellerLedger(id: number | null) {
  return useQuery({
    queryKey: payKeys.ledger(id ?? 0),
    queryFn: ({ signal }) => get<ResellerLedgerRow[]>(`/resellers/${id}/ledger`, undefined, signal),
    enabled: id !== null,
  });
}

export function useResellerPayouts(status: string) {
  return useQuery({
    queryKey: payKeys.resellerPayouts(status),
    queryFn: ({ signal }) =>
      get<ResellerPayout[]>('/reseller-payouts', { status: status || undefined }, signal),
  });
}

export function useCreateResellerPayout() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({
      resellerId,
      values,
    }: {
      resellerId: number;
      values: ResellerPayoutForm;
    }) =>
      camel<ResellerPayout>(
        await http.post<unknown>(
          `${BASE}/resellers/${resellerId}/payouts`,
          resellerPayoutBody(values),
        ),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useSettleResellerPayout() {
  const done = useDone();
  return useMutation({
    mutationFn: ({
      id,
      action,
      reference,
    }: {
      id: number;
      action: 'paid' | 'cancel';
      reference: string;
    }) =>
      http.post<unknown>(`${BASE}/reseller-payouts/${id}/${action}`, {
        reference: reference.trim() || null,
      }),
    onSuccess: done,
  });
}

// ── automatic owner payouts ────────────────────────────────────────────

export function usePayoutSettings() {
  return useQuery({
    queryKey: payKeys.payoutSettings,
    queryFn: ({ signal }) => get<PayoutSettings>('/payout-settings', undefined, signal),
  });
}

export function useSavePayoutSettings() {
  const done = useDone();
  return useMutation({
    mutationFn: async (values: PayoutSettingsForm) =>
      camel<PayoutSettings>(
        await http.put<unknown>(`${BASE}/payout-settings`, payoutSettingsBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function usePayoutTransfers(status: string) {
  return useQuery({
    queryKey: payKeys.transfers(status),
    queryFn: ({ signal }) =>
      get<PayoutTransfer[]>('/payout-transfers', { status: status || undefined }, signal),
    refetchInterval: 30_000,
  });
}

export function useSendPayout() {
  const done = useDone();
  return useMutation({
    mutationFn: (payoutId: number) => http.post<unknown>(`${BASE}/payouts/${payoutId}/send`, {}),
    onSuccess: done,
  });
}
