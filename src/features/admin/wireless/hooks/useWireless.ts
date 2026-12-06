import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import type { ApFormValues, SiteFormValues, SsidFormValues } from '../schemas/wireless.schema';
import {
  camel,
  type AccessPoint,
  type PollSummary,
  type Ssid,
  type WirelessAlert,
  type WirelessClient,
  type WirelessOverview,
  type WirelessSite,
  type WirelessUsageReport,
} from '../types';

const BASE = '/v1/wireless';

export const wirelessKeys = {
  all: ['admin', 'wireless'] as const,
  overview: ['admin', 'wireless', 'overview'] as const,
  sites: ['admin', 'wireless', 'sites'] as const,
  aps: (siteId?: number) => ['admin', 'wireless', 'aps', siteId ?? 'all'] as const,
  ssids: (siteId?: number) => ['admin', 'wireless', 'ssids', siteId ?? 'all'] as const,
  clients: (p: ClientParams) => ['admin', 'wireless', 'clients', p] as const,
  usage: (p: WirelessUsageParams) => ['admin', 'wireless', 'usage', p] as const,
  alerts: (p: AlertParams) => ['admin', 'wireless', 'alerts', p] as const,
};

export interface ClientParams {
  siteId?: number;
  apId?: number;
  search: string;
}
export interface WirelessUsageParams {
  siteId?: number;
  from: string;
  to: string;
  group: 'day' | 'month';
}
export interface AlertParams {
  siteId?: number;
  openOnly: boolean;
}

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

export function useWirelessOverview() {
  return useQuery({
    queryKey: wirelessKeys.overview,
    queryFn: ({ signal }) => get<WirelessOverview>('/overview', undefined, signal),
    refetchInterval: 30_000,
  });
}

export function useWirelessSites() {
  return useQuery({
    queryKey: wirelessKeys.sites,
    queryFn: ({ signal }) => get<WirelessSite[]>('/sites', undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useAccessPoints(siteId?: number) {
  return useQuery({
    queryKey: wirelessKeys.aps(siteId),
    queryFn: ({ signal }) => get<AccessPoint[]>('/aps', { site_id: siteId }, signal),
    refetchInterval: 60_000,
  });
}

export function useSsids(siteId?: number) {
  return useQuery({
    queryKey: wirelessKeys.ssids(siteId),
    queryFn: ({ signal }) => get<Ssid[]>('/ssids', { site_id: siteId }, signal),
  });
}

export function useWirelessClients(p: ClientParams) {
  return useQuery({
    queryKey: wirelessKeys.clients(p),
    queryFn: ({ signal }) =>
      get<WirelessClient[]>(
        '/clients',
        { site_id: p.siteId, ap_id: p.apId, search: p.search || undefined },
        signal,
      ),
    refetchInterval: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useWirelessUsage(p: WirelessUsageParams) {
  return useQuery({
    queryKey: wirelessKeys.usage(p),
    queryFn: ({ signal }) =>
      get<WirelessUsageReport>(
        '/usage',
        { site_id: p.siteId, from: p.from || undefined, to: p.to || undefined, group: p.group },
        signal,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useWirelessAlerts(p: AlertParams) {
  return useQuery({
    queryKey: wirelessKeys.alerts(p),
    queryFn: ({ signal }) =>
      get<WirelessAlert[]>(
        '/alerts',
        { site_id: p.siteId, open_only: p.openOnly || undefined },
        signal,
      ),
    refetchInterval: 60_000,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: wirelessKeys.all });
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));
const text = (v: string) => v.trim() || null;

export function siteBody(v: SiteFormValues) {
  return {
    name: v.name.trim(),
    controller_router_id: v.controllerRouterId ? Number(v.controllerRouterId) : null,
    controller_kind: v.controllerKind,
    address: text(v.address),
    latitude: num(v.latitude),
    longitude: num(v.longitude),
    alert_phone: text(v.alertPhone),
    status: v.status,
  };
}

export function apBody(v: ApFormValues) {
  return {
    site_id: Number(v.siteId),
    name: v.name.trim(),
    mac_address: v.macAddress.trim(),
    environment: v.environment,
    latitude: num(v.latitude),
    longitude: num(v.longitude),
    notes: text(v.notes),
  };
}

export function ssidBody(v: SsidFormValues) {
  return {
    site_id: Number(v.siteId),
    ssid: v.ssid.trim(),
    security: v.security,
    // Empty on edit keeps the stored passphrase.
    passphrase: v.security === 'open' || v.passphrase === '' ? undefined : v.passphrase,
    band: v.band,
    vlan_id: num(v.vlanId),
    is_guest: v.isGuest,
    hidden: v.hidden,
    client_isolation: v.clientIsolation,
    max_clients: num(v.maxClients),
    rate_limit: text(v.rateLimit),
    schedule_enabled: v.scheduleEnabled,
    schedule_days: v.scheduleDays.length ? v.scheduleDays.join(',') : null,
    schedule_from: v.scheduleEnabled ? v.scheduleFrom : null,
    schedule_to: v.scheduleEnabled ? v.scheduleTo : null,
    enabled: v.enabled,
  };
}

function useSave<V, R>(path: string, body: (v: V) => unknown) {
  const invalidate = useInvalidate();
  return useMutation({
    meta: { silent: true },
    mutationFn: async ({ id, values }: { id?: number; values: V }) =>
      camel<R>(
        id
          ? await http.put<unknown>(`${BASE}${path}/${id}`, body(values))
          : await http.post<unknown>(`${BASE}${path}`, body(values)),
      ),
    onSuccess: invalidate,
  });
}

function useRemove(path: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: number) => {
      await http.delete<unknown>(`${BASE}${path}/${id}`);
    },
    onSuccess: invalidate,
  });
}

export const useSaveSite = () => useSave<SiteFormValues, WirelessSite>('/sites', siteBody);
export const useSaveAp = () => useSave<ApFormValues, AccessPoint>('/aps', apBody);
export const useSaveSsid = () => useSave<SsidFormValues, Ssid>('/ssids', ssidBody);
export const useDeleteSite = () => useRemove('/sites');
export const useDeleteAp = () => useRemove('/aps');
export const useDeleteSsid = () => useRemove('/ssids');

export function usePollSite() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: number) =>
      camel<PollSummary>(await http.post<unknown>(`${BASE}/sites/${id}/poll`, {})),
    onSuccess: invalidate,
  });
}

export function useApplySite() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: number) => {
      await http.post<unknown>(`${BASE}/sites/${id}/apply`, {});
    },
    onSuccess: invalidate,
  });
}

export function useToggleSsid() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, enabled }: { id: number; enabled: boolean }) =>
      camel<Ssid>(await http.post<unknown>(`${BASE}/ssids/${id}/toggle`, { enabled })),
    onSuccess: invalidate,
  });
}
