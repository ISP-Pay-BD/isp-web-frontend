import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import type {
  ImageFormValues,
  ProfileFormValues,
  RolloutFormValues,
  WindowFormValues,
} from '../schemas/network-control.schema';
import {
  camel,
  type DnsAssignment,
  type DnsFilterConfig,
  type DnsProfile,
  type FirmwareImage,
  type InventoryRow,
  type ParentalDevice,
  type Rollout,
  type RolloutDetail,
  type SpeedWindow,
  type SpotSpeedNow,
} from '../types';

const BASE = '/v1/network-control';

export const ncKeys = {
  all: ['admin', 'network-control'] as const,
  images: ['admin', 'network-control', 'images'] as const,
  inventory: ['admin', 'network-control', 'inventory'] as const,
  rollouts: ['admin', 'network-control', 'rollouts'] as const,
  rollout: (id: number) => ['admin', 'network-control', 'rollouts', id] as const,
  windows: ['admin', 'network-control', 'windows'] as const,
  speedNow: ['admin', 'network-control', 'speed-now'] as const,
  profiles: ['admin', 'network-control', 'profiles'] as const,
  preview: (id: number) => ['admin', 'network-control', 'profiles', id, 'preview'] as const,
  assignments: ['admin', 'network-control', 'assignments'] as const,
  parental: (customerId?: number) =>
    ['admin', 'network-control', 'parental', customerId ?? null] as const,
};

const opt = (v: string) => (v.trim() === '' ? null : Number(v));

export function imageBody(v: ImageFormValues) {
  return {
    vendor: v.vendor,
    model: v.model.trim(),
    version: v.version.trim(),
    url: v.url.trim(),
    sha256: v.sha256.trim().toLowerCase(),
    size_bytes: opt(v.sizeBytes),
    release_notes: v.releaseNotes.trim() || null,
    active: v.active,
  };
}

export function rolloutBody(v: RolloutFormValues) {
  return {
    image_id: Number(v.imageId),
    name: v.name.trim(),
    spot_ids: v.spotIds.length ? v.spotIds : null,
    batch_size: Number(v.batchSize),
    batch_percent: v.batchMode === 'percent' ? Number(v.batchPercent) : null,
    batch_interval_minutes: Number(v.batchIntervalMinutes),
    failure_threshold_percent: Number(v.failureThresholdPercent),
    min_reports: Number(v.minReports),
    device_timeout_minutes: Number(v.deviceTimeoutMinutes),
    // datetime-local is the admin's local time; the API wants UTC.
    scheduled_at: v.startNow ? null : new Date(v.scheduledAt).toISOString(),
  };
}

export function windowBody(v: WindowFormValues) {
  return {
    spot_id: opt(v.spotId),
    label: v.label.trim() || null,
    days: v.days,
    from: v.from,
    to: v.to,
    down_kbps: Number(v.downKbps),
    up_kbps: Number(v.upKbps),
    enabled: v.enabled,
  };
}

export function profileBody(v: ProfileFormValues) {
  return {
    name: v.name.trim(),
    block_adult: v.blockAdult,
    block_gambling: v.blockGambling,
    block_malware: v.blockMalware,
    block_social: v.blockSocial,
    safe_search: v.safeSearch,
    provider: v.provider,
    custom_dns: v.provider === 'custom' ? v.customDns.trim() || null : null,
    blocklist: v.blocklist.trim() || null,
    allowlist: v.allowlist.trim() || null,
    is_default: v.isDefault,
  };
}

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ncKeys.all });
}

// ── firmware ───────────────────────────────────────────────────────────

export function useFirmwareImages() {
  return useQuery({
    queryKey: ncKeys.images,
    queryFn: ({ signal }) => get<FirmwareImage[]>('/firmware/images', undefined, signal),
  });
}

export function useInventory() {
  return useQuery({
    queryKey: ncKeys.inventory,
    queryFn: ({ signal }) => get<InventoryRow[]>('/firmware/inventory', undefined, signal),
  });
}

export function useRollouts() {
  return useQuery({
    queryKey: ncKeys.rollouts,
    queryFn: ({ signal }) => get<Rollout[]>('/firmware/rollouts', undefined, signal),
    refetchInterval: 30_000,
  });
}

export function useRollout(id: number | null) {
  return useQuery({
    queryKey: ncKeys.rollout(id ?? 0),
    queryFn: ({ signal }) => get<RolloutDetail>(`/firmware/rollouts/${id}`, undefined, signal),
    enabled: id !== null,
    refetchInterval: 15_000,
  });
}

export function useSaveImage() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: ImageFormValues }) =>
      camel<FirmwareImage>(
        id
          ? await http.put<unknown>(`${BASE}/firmware/images/${id}`, imageBody(values))
          : await http.post<unknown>(`${BASE}/firmware/images`, imageBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteImage() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/firmware/images/${id}`),
    onSuccess: done,
  });
}

export function useCreateRollout() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (values: RolloutFormValues) =>
      camel<Rollout>(await http.post<unknown>(`${BASE}/firmware/rollouts`, rolloutBody(values))),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useRolloutAction() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'pause' | 'resume' | 'cancel' }) =>
      camel<Rollout>(await http.post<unknown>(`${BASE}/firmware/rollouts/${id}/${action}`, {})),
    onSuccess: done,
  });
}

// ── speed schedule ─────────────────────────────────────────────────────

export function useSpeedWindows() {
  return useQuery({
    queryKey: ncKeys.windows,
    queryFn: ({ signal }) => get<SpeedWindow[]>('/speed-windows', undefined, signal),
  });
}

export function useSpeedNow() {
  return useQuery({
    queryKey: ncKeys.speedNow,
    queryFn: ({ signal }) => get<SpotSpeedNow[]>('/speed-windows/now', undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useSaveWindow() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: WindowFormValues }) =>
      camel<SpeedWindow>(
        id
          ? await http.put<unknown>(`${BASE}/speed-windows/${id}`, windowBody(values))
          : await http.post<unknown>(`${BASE}/speed-windows`, windowBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteWindow() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/speed-windows/${id}`),
    onSuccess: done,
  });
}

// ── DNS filter ─────────────────────────────────────────────────────────

export function useDnsProfiles() {
  return useQuery({
    queryKey: ncKeys.profiles,
    queryFn: ({ signal }) => get<DnsProfile[]>('/dns-profiles', undefined, signal),
  });
}

export function useDnsPreview(id: number | null) {
  return useQuery({
    queryKey: ncKeys.preview(id ?? 0),
    queryFn: ({ signal }) => get<DnsFilterConfig>(`/dns-profiles/${id}/preview`, undefined, signal),
    enabled: id !== null,
  });
}

export function useDnsAssignments() {
  return useQuery({
    queryKey: ncKeys.assignments,
    queryFn: ({ signal }) => get<DnsAssignment[]>('/dns-assignments', undefined, signal),
  });
}

export function useSaveProfile() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: ProfileFormValues }) =>
      camel<DnsProfile>(
        id
          ? await http.put<unknown>(`${BASE}/dns-profiles/${id}`, profileBody(values))
          : await http.post<unknown>(`${BASE}/dns-profiles`, profileBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteProfile() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/dns-profiles/${id}`),
    onSuccess: done,
  });
}

export function useAssignProfile() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ spotId, profileId }: { spotId: number; profileId: number | null }) =>
      http.put<unknown>(`${BASE}/dns-assignments/${spotId}`, { profile_id: profileId }),
    onSuccess: done,
  });
}

// ── parental control (read-only) ───────────────────────────────────────

export function useParentalAdmin(customerId?: number) {
  return useQuery({
    queryKey: ncKeys.parental(customerId),
    queryFn: ({ signal }) =>
      get<ParentalDevice[]>('/parental', { customer_id: customerId || undefined }, signal),
  });
}
