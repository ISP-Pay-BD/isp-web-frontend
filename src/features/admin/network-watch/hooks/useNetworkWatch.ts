import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, saveBlob } from '@/lib/api/client';
import { sessionParams } from '../utils';
import {
  camel,
  type AlertSettings,
  type BlockEntry,
  type ExportAudit,
  type FraudFlag,
  type FraudSettings,
  type IncidentPage,
  type SessionLogPage,
  type TopTalker,
  type UsageSeries,
} from '../types';

const BASE = '/v1/network-watch';

export interface SessionFilters {
  phone: string;
  mac: string;
  ip: string;
  from: string;
  to: string;
}

export interface UsageTarget {
  purchaseId?: number;
  customerId?: number;
}

export const nwKeys = {
  all: ['admin', 'network-watch'] as const,
  incidents: (status: string, kind: string, page: number) =>
    ['admin', 'network-watch', 'incidents', status, kind, page] as const,
  alertSettings: ['admin', 'network-watch', 'alert-settings'] as const,
  flags: (status: string) => ['admin', 'network-watch', 'flags', status] as const,
  blocklist: ['admin', 'network-watch', 'blocklist'] as const,
  fraudSettings: ['admin', 'network-watch', 'fraud-settings'] as const,
  sessions: (f: SessionFilters, page: number) =>
    ['admin', 'network-watch', 'sessions', f, page] as const,
  exports: ['admin', 'network-watch', 'exports'] as const,
  retention: ['admin', 'network-watch', 'retention'] as const,
  series: (t: UsageTarget, minutes: number) =>
    ['admin', 'network-watch', 'series', t, minutes] as const,
  top: (minutes: number) => ['admin', 'network-watch', 'top', minutes] as const,
};

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: nwKeys.all });
}

// ── incidents + alert settings ──────────────────────────────────────────

export function useIncidents(status: string, kind: string, page: number) {
  return useQuery({
    queryKey: nwKeys.incidents(status, kind, page),
    queryFn: ({ signal }) =>
      get<IncidentPage>(
        '/incidents',
        { status: status || undefined, kind: kind || undefined, page, per_page: 50 },
        signal,
      ),
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useResolveIncident() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.post<unknown>(`${BASE}/incidents/${id}/resolve`, {}),
    onSuccess: done,
  });
}

export function useAlertSettings() {
  return useQuery({
    queryKey: nwKeys.alertSettings,
    queryFn: ({ signal }) => get<AlertSettings>('/alert-settings', undefined, signal),
  });
}

export function alertSettingsBody(v: AlertSettings) {
  return {
    alert_enabled: v.alertEnabled,
    threshold_minutes: v.thresholdMinutes,
    watch_spots: v.watchSpots,
    watch_aps: v.watchAps,
    watch_routers: v.watchRouters,
    notify_in_app: v.notifyInApp,
    notify_sms: v.notifySms,
    notify_push: v.notifyPush,
    notify_owner: v.notifyOwner,
    alert_phone: v.alertPhone?.trim() || null,
    quiet_enabled: v.quietEnabled,
    quiet_from: v.quietFrom || null,
    quiet_to: v.quietTo || null,
    renotify_minutes: v.renotifyMinutes,
    flap_window_minutes: v.flapWindowMinutes,
  };
}

export function useSaveAlertSettings() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: AlertSettings) =>
      camel<AlertSettings>(await http.put<unknown>(`${BASE}/alert-settings`, alertSettingsBody(v))),
    onSuccess: done,
    meta: { silent: true },
  });
}

// ── fraud ───────────────────────────────────────────────────────────────

export function useFraudFlags(status: string) {
  return useQuery({
    queryKey: nwKeys.flags(status),
    queryFn: ({ signal }) => get<FraudFlag[]>('/fraud/flags', { status: status || 'all' }, signal),
    refetchInterval: 60_000,
  });
}

export function useDismissFlag() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.post<unknown>(`${BASE}/fraud/flags/${id}/dismiss`, {}),
    onSuccess: done,
  });
}

export function useBlockFlag() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ id, reason, days }: { id: number; reason?: string; days?: number | null }) =>
      http.post<unknown>(`${BASE}/fraud/flags/${id}/block`, {
        reason: reason?.trim() || null,
        days: days ?? null,
      }),
    onSuccess: done,
  });
}

export function useBlocklist() {
  return useQuery({
    queryKey: nwKeys.blocklist,
    queryFn: ({ signal }) => get<BlockEntry[]>('/fraud/blocklist', undefined, signal),
  });
}

export function useAddBlock() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (v: { kind: 'phone' | 'mac'; value: string; reason: string; days: string }) =>
      http.post<unknown>(`${BASE}/fraud/blocklist`, {
        kind: v.kind,
        value: v.value.trim(),
        reason: v.reason.trim() || null,
        days: v.days.trim() === '' ? null : Number(v.days),
      }),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useRemoveBlock() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/fraud/blocklist/${id}`),
    onSuccess: done,
  });
}

export function useFraudSettings() {
  return useQuery({
    queryKey: nwKeys.fraudSettings,
    queryFn: ({ signal }) => get<FraudSettings>('/fraud/settings', undefined, signal),
  });
}

export function fraudSettingsBody(v: FraudSettings) {
  return {
    fraud_enabled: v.fraudEnabled,
    fraud_enforce: v.fraudEnforce,
    fraud_window_minutes: v.fraudWindowMinutes,
    max_otp_per_phone: v.maxOtpPerPhone,
    max_otp_per_mac: v.maxOtpPerMac,
    max_phones_per_mac: v.maxPhonesPerMac,
    max_macs_per_phone: v.maxMacsPerPhone,
    max_trials_per_spot: v.maxTrialsPerSpot,
    max_payment_failures: v.maxPaymentFailures,
  };
}

export function useSaveFraudSettings() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: FraudSettings) =>
      camel<FraudSettings>(await http.put<unknown>(`${BASE}/fraud/settings`, fraudSettingsBody(v))),
    onSuccess: done,
    meta: { silent: true },
  });
}

// ── connection log ──────────────────────────────────────────────────────

export function useSessionLog(f: SessionFilters, page: number) {
  return useQuery({
    queryKey: nwKeys.sessions(f, page),
    queryFn: ({ signal }) =>
      get<SessionLogPage>('/session-log', sessionParams(f, page, 50), signal),
    placeholderData: keepPreviousData,
  });
}

export function useExportSessionLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (f: SessionFilters) => {
      const { blob, filename } = await http.download(
        `${BASE}/session-log/export`,
        sessionParams(f),
      );
      saveBlob(blob, filename ?? 'connection-log.csv');
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: nwKeys.exports }),
  });
}

export function useExportAudits() {
  return useQuery({
    queryKey: nwKeys.exports,
    queryFn: ({ signal }) => get<ExportAudit[]>('/session-log/exports', undefined, signal),
  });
}

export function useRetention() {
  return useQuery({
    queryKey: nwKeys.retention,
    queryFn: ({ signal }) =>
      get<{ logRetentionDays: number }>('/session-log/settings', undefined, signal),
  });
}

export function useSaveRetention() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (days: number) =>
      http.put<unknown>(`${BASE}/session-log/settings`, { log_retention_days: days }),
    onSuccess: done,
  });
}

// ── usage ───────────────────────────────────────────────────────────────

export function useUsageSeries(target: UsageTarget | null, minutes: number, live = true) {
  return useQuery({
    queryKey: nwKeys.series(target ?? {}, minutes),
    queryFn: ({ signal }) =>
      get<UsageSeries>(
        '/usage/series',
        { purchase_id: target?.purchaseId, customer_id: target?.customerId, minutes },
        signal,
      ),
    enabled: !!target && (target.purchaseId != null || target.customerId != null),
    refetchInterval: live ? 30_000 : false,
    placeholderData: keepPreviousData,
  });
}

export function useTopTalkers(minutes: number) {
  return useQuery({
    queryKey: nwKeys.top(minutes),
    queryFn: ({ signal }) => get<TopTalker[]>('/usage/top', { minutes, limit: 20 }, signal),
    refetchInterval: 30_000,
  });
}
