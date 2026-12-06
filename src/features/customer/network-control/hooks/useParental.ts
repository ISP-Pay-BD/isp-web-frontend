import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import {
  camel,
  cleanMac,
  type OwnerSpeedSchedule,
  type ParentalDevice,
} from '@/features/admin/network-control/types';
import type { DeviceFormValues } from '@/features/admin/network-control/schemas/network-control.schema';

const BASE = '/v1/portal/parental-control';

export interface KnownDevice {
  macAddress: string;
  hostname: string | null;
  network: string;
  spotId: number;
  spotName: string;
  lastSeenAt: string;
}

export interface HomeRouter {
  id: number;
  name: string;
  status: string;
}

export interface ProfileOption {
  id: number;
  name: string;
  blockAdult: boolean;
  blockGambling: boolean;
  blockSocial: boolean;
  safeSearch: boolean;
}

export interface ParentalOverview {
  settings: { safeSearch: boolean; dnsProfileId: number | null };
  devices: ParentalDevice[];
  knownDevices: KnownDevice[];
  routers: HomeRouter[];
  profiles: ProfileOption[];
  timezone: string;
}

export const parentalKeys = {
  all: ['customer', 'parental-control'] as const,
  speed: ['customer', 'guest-speed'] as const,
};

export function deviceBody(v: DeviceFormValues) {
  return {
    mac_address: cleanMac(v.macAddress) ?? v.macAddress.trim(),
    label: v.label.trim(),
    spot_id: v.spotId ? Number(v.spotId) : null,
    rules: v.rules.map((r) => ({ days: r.days, from: r.from, to: r.to, enabled: r.enabled })),
  };
}

export function useParental() {
  return useQuery({
    queryKey: parentalKeys.all,
    queryFn: async ({ signal }) =>
      camel<ParentalOverview>(await http.get<unknown>(BASE, undefined, signal)),
    refetchInterval: 60_000,
  });
}

function useDone() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: parentalKeys.all });
}

export function useSaveDevice() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: DeviceFormValues }) =>
      camel<ParentalDevice>(
        id
          ? await http.put<unknown>(`${BASE}/devices/${id}`, deviceBody(values))
          : await http.post<unknown>(`${BASE}/devices`, deviceBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteDevice() {
  const done = useDone();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/devices/${id}`),
    onSuccess: done,
  });
}

export function usePauseDevice() {
  const done = useDone();
  return useMutation({
    mutationFn: async ({
      id,
      minutes,
      resume,
    }: {
      id: number;
      minutes?: number | null;
      resume?: boolean;
    }) =>
      camel<ParentalDevice>(
        resume
          ? await http.post<unknown>(`${BASE}/devices/${id}/resume`, {})
          : await http.post<unknown>(`${BASE}/devices/${id}/pause`, { minutes: minutes ?? null }),
      ),
    onSuccess: done,
  });
}

export function useSaveParentalSettings() {
  const done = useDone();
  return useMutation({
    mutationFn: (v: { safeSearch: boolean; dnsProfileId: number | null }) =>
      http.put<unknown>(`${BASE}/settings`, {
        safe_search: v.safeSearch,
        dns_profile_id: v.dnsProfileId,
      }),
    onSuccess: done,
  });
}

export function useOwnerSpeedSchedule() {
  return useQuery({
    queryKey: parentalKeys.speed,
    queryFn: async ({ signal }) =>
      camel<OwnerSpeedSchedule>(
        await http.get<unknown>('/v1/portal/network-control/speed-schedule', undefined, signal),
      ),
  });
}
