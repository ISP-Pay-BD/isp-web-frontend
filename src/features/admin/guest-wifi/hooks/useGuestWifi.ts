import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import {
  toCents,
  type PlanFormValues,
  type SettingsFormValues,
  type SpotFormValues,
} from '../schemas/guest.schema';
import {
  camel,
  type GuestDashboard,
  type GuestPayout,
  type GuestPlan,
  type GuestPurchase,
  type GuestSettings,
  type GuestSpot,
} from '../types';

const BASE = '/v1/guest-wifi';

export const guestKeys = {
  all: ['admin', 'guest-wifi'] as const,
  settings: ['admin', 'guest-wifi', 'settings'] as const,
  dashboard: ['admin', 'guest-wifi', 'dashboard'] as const,
  spots: ['admin', 'guest-wifi', 'spots'] as const,
  plans: ['admin', 'guest-wifi', 'plans'] as const,
  vouchers: (p: VoucherParams) => ['admin', 'guest-wifi', 'vouchers', p] as const,
  purchases: (p: PurchaseParams) => ['admin', 'guest-wifi', 'purchases', p] as const,
  payouts: (status: string) => ['admin', 'guest-wifi', 'payouts', status] as const,
};

export interface VoucherParams {
  batchId: string;
  status: string;
}
export interface PurchaseParams {
  spotId?: number;
  status: string;
  kind: string;
  from: string;
  to: string;
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));

export function settingsBody(v: SettingsFormValues) {
  return {
    enabled: v.enabled,
    owner_share_percent: Number(v.ownerSharePercent),
    trial_minutes: Number(v.trialMinutes),
    min_payout_cents: toCents(v.minPayout),
    public_ssid: v.publicSsid.trim(),
    portal_title: v.portalTitle.trim() || null,
  };
}

export function spotBody(v: SpotFormValues) {
  return {
    name: v.name.trim(),
    owner_customer_id: num(v.ownerCustomerId),
    device_kind: v.deviceKind,
    nas_id: num(v.nasId),
    sharing_enabled: v.sharingEnabled,
    schedule_enabled: v.scheduleEnabled,
    schedule_from: v.scheduleEnabled ? v.scheduleFrom : null,
    schedule_to: v.scheduleEnabled ? v.scheduleTo : null,
    max_guests: Number(v.maxGuests),
    guest_down_kbps: Number(v.guestDownKbps),
    guest_up_kbps: Number(v.guestUpKbps),
    owner_share_percent: num(v.ownerSharePercent),
    address: v.address.trim() || null,
    latitude: num(v.latitude),
    longitude: num(v.longitude),
    status: v.disabled ? 'disabled' : 'active',
  };
}

export function planBody(v: PlanFormValues) {
  return {
    name: v.name.trim(),
    duration_minutes: Number(v.durationMinutes),
    data_limit_mb: num(v.dataLimitMb),
    price_cents: toCents(v.price),
    down_kbps: num(v.downKbps),
    up_kbps: num(v.upKbps),
    active: v.active,
    sort_order: num(v.sortOrder) ?? 0,
  };
}

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

export function useGuestSettings() {
  return useQuery({
    queryKey: guestKeys.settings,
    queryFn: ({ signal }) => get<GuestSettings>('/settings', undefined, signal),
  });
}

export function useGuestDashboard() {
  return useQuery({
    queryKey: guestKeys.dashboard,
    queryFn: ({ signal }) => get<GuestDashboard>('/dashboard', undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useGuestSpots() {
  return useQuery({
    queryKey: guestKeys.spots,
    queryFn: ({ signal }) => get<GuestSpot[]>('/spots', undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useGuestPlans() {
  return useQuery({
    queryKey: guestKeys.plans,
    queryFn: ({ signal }) => get<GuestPlan[]>('/plans', undefined, signal),
  });
}

export function useGuestVouchers(p: VoucherParams) {
  return useQuery({
    queryKey: guestKeys.vouchers(p),
    queryFn: ({ signal }) =>
      get<GuestPurchase[]>(
        '/vouchers',
        { batch_id: p.batchId || undefined, status: p.status || undefined },
        signal,
      ),
  });
}

export function useGuestPurchases(p: PurchaseParams) {
  return useQuery({
    queryKey: guestKeys.purchases(p),
    queryFn: ({ signal }) =>
      get<GuestPurchase[]>(
        '/purchases',
        {
          spot_id: p.spotId,
          status: p.status || undefined,
          kind: p.kind || undefined,
          from: p.from || undefined,
          to: p.to || undefined,
        },
        signal,
      ),
  });
}

export function useGuestPayouts(status: string) {
  return useQuery({
    queryKey: guestKeys.payouts(status),
    queryFn: ({ signal }) =>
      get<GuestPayout[]>('/payouts', { status: status || undefined }, signal),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: guestKeys.all });
}

export function useSaveSettings() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: SettingsFormValues) =>
      camel<GuestSettings>(await http.put<unknown>(`${BASE}/settings`, settingsBody(v))),
    onSuccess: done,
    meta: { silent: true },
  });
}

export interface SavedSpot {
  spot: GuestSpot;
  /** Only when the spot was just created. */
  agentToken: string | null;
}

export function useSaveSpot() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: number;
      values: SpotFormValues;
    }): Promise<SavedSpot> => {
      if (id) {
        const spot = camel<GuestSpot>(
          await http.put<unknown>(`${BASE}/spots/${id}`, spotBody(values)),
        );
        return { spot, agentToken: null };
      }
      return camel<SavedSpot>(await http.post<unknown>(`${BASE}/spots`, spotBody(values)));
    },
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDisableSpot() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/spots/${id}`),
    onSuccess: done,
  });
}

export function useRotateToken() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (id: number) =>
      camel<{ agentToken: string }>(await http.post<unknown>(`${BASE}/spots/${id}/token`, {})),
    onSuccess: done,
  });
}

export function useSavePlan() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: PlanFormValues }) =>
      camel<GuestPlan>(
        id
          ? await http.put<unknown>(`${BASE}/plans/${id}`, planBody(values))
          : await http.post<unknown>(`${BASE}/plans`, planBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeletePlan() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/plans/${id}`),
    onSuccess: done,
  });
}

export function useCreateVouchers() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: { planId: number; count: number }) =>
      camel<{ batchId: string; codes: string[] }>(
        await http.post<unknown>(`${BASE}/vouchers`, { plan_id: v.planId, count: v.count }),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useVoidVoucher() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.post<unknown>(`${BASE}/vouchers/${id}/void`, {}),
    onSuccess: done,
  });
}

export function useDecidePayout() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ id, approve, reference }: { id: number; approve: boolean; reference: string }) =>
      http.post<unknown>(`${BASE}/payouts/${id}/${approve ? 'approve' : 'reject'}`, {
        reference: reference.trim() || null,
      }),
    onSuccess: done,
  });
}
