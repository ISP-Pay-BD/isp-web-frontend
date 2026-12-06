import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { camel, type GuestPayout, type GuestSpot } from '@/features/admin/guest-wifi/types';
import { toCents } from '@/features/admin/guest-wifi/schemas/guest.schema';

const BASE = '/v1/portal/guest-wifi';

export interface LedgerRow {
  id: number;
  spotId: number | null;
  purchaseId: number | null;
  payoutId: number | null;
  kind: 'earning' | 'payout' | 'payout_back' | 'adjustment';
  amountCents: number;
  note: string | null;
  createdAt: string;
}

export interface OwnerSummary {
  enabled: boolean;
  spots: GuestSpot[];
  balanceCents: number;
  earned30dCents: number;
  earnedTotalCents: number;
  minPayoutCents: number;
  sharePercent: number;
  ledger: LedgerRow[];
  payouts: GuestPayout[];
}

export interface SpotDevice {
  id: number;
  macAddress: string;
  hostname: string | null;
  network: 'guest' | 'private';
  status: 'pending' | 'allowed' | 'blocked';
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface SharingValues {
  sharingEnabled: boolean;
  scheduleEnabled: boolean;
  scheduleFrom: string;
  scheduleTo: string;
  maxGuests: string;
}

export interface PayoutValues {
  amount: string;
  method: 'bill_credit' | 'bkash';
  account: string;
}

export const ownerKeys = {
  all: ['customer', 'guest-wifi'] as const,
  summary: ['customer', 'guest-wifi', 'summary'] as const,
  devices: (spotId: number) => ['customer', 'guest-wifi', 'devices', spotId] as const,
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Error text for the sharing form, or null when it can be sent. */
export function sharingError(v: SharingValues): string | null {
  const n = Number(v.maxGuests);
  if (!/^\d+$/.test(v.maxGuests.trim()) || n < 1 || n > 50) return 'Enter 1 to 50 guests';
  if (v.scheduleEnabled && (!TIME.test(v.scheduleFrom) || !TIME.test(v.scheduleTo)))
    return 'Enter times like 08:00';
  return null;
}

export function sharingBody(v: SharingValues) {
  return {
    sharing_enabled: v.sharingEnabled,
    schedule_enabled: v.scheduleEnabled,
    schedule_from: v.scheduleEnabled ? v.scheduleFrom : null,
    schedule_to: v.scheduleEnabled ? v.scheduleTo : null,
    max_guests: Number(v.maxGuests),
  };
}

/** Error text for a payout request, or null when it can be sent. */
export function payoutError(
  v: PayoutValues,
  balanceCents: number,
  minCents: number,
): string | null {
  if (!/^\d+(\.\d{1,2})?$/.test(v.amount.trim())) return 'Enter an amount like 500';
  const cents = toCents(v.amount);
  if (cents < minCents) return 'Below the smallest payout';
  if (cents > balanceCents) return 'More than your balance';
  if (v.method === 'bkash' && !/^01\d{9}$/.test(v.account.trim())) return 'Enter your bKash number';
  return null;
}

export function payoutBody(v: PayoutValues) {
  return {
    amount_cents: toCents(v.amount),
    method: v.method,
    account: v.method === 'bkash' ? v.account.trim() : null,
  };
}

export function useOwnerSummary() {
  return useQuery({
    queryKey: ownerKeys.summary,
    queryFn: async ({ signal }) =>
      camel<OwnerSummary>(await http.get<unknown>(BASE, undefined, signal)),
    refetchInterval: 60_000,
  });
}

export function useSpotDevices(spotId: number | null) {
  return useQuery({
    queryKey: ownerKeys.devices(spotId ?? 0),
    enabled: spotId !== null,
    queryFn: async ({ signal }) =>
      camel<SpotDevice[]>(
        await http.get<unknown>(`${BASE}/spots/${spotId}/devices`, undefined, signal),
      ),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ownerKeys.all });
}

export function useSaveSharing() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ spotId, values }: { spotId: number; values: SharingValues }) =>
      http.put<unknown>(`${BASE}/spots/${spotId}/sharing`, sharingBody(values)),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useSetDevice() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({
      spotId,
      deviceId,
      status,
    }: {
      spotId: number;
      deviceId: number;
      status: 'allowed' | 'blocked';
    }) => http.put<unknown>(`${BASE}/spots/${spotId}/devices/${deviceId}`, { status }),
    onSuccess: done,
  });
}

export function useRequestPayout() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (v: PayoutValues) => http.post<unknown>(`${BASE}/payouts`, payoutBody(v)),
    onSuccess: done,
    meta: { silent: true },
  });
}
