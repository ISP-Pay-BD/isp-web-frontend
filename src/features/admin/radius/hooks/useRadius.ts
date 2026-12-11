import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import type {
  NasFormValues,
  RadiusSettingsValues,
  SpeedFormValues,
} from '../schemas/radius.schema';
import {
  camel,
  type AuthLogRow,
  type CoaLogRow,
  type CoaResult,
  type CustomerRadiusView,
  type CustomerSyncResult,
  type Nas,
  type Paged,
  type RadiusSession,
  type RadiusSettings,
  type RadiusStatus,
  type SyncResult,
  type UsageReport,
} from '../types';

const BASE = '/v1/radius';

export const radiusKeys = {
  all: ['admin', 'radius'] as const,
  status: ['admin', 'radius', 'status'] as const,
  settings: ['admin', 'radius', 'settings'] as const,
  nas: ['admin', 'radius', 'nas'] as const,
  sessions: (p: SessionParams) => ['admin', 'radius', 'sessions', p] as const,
  usage: (p: UsageParams) => ['admin', 'radius', 'usage', p] as const,
  authLog: (p: AuthLogParams) => ['admin', 'radius', 'auth-log', p] as const,
  coaLog: ['admin', 'radius', 'coa-log'] as const,
  customer: (id: string) => ['admin', 'radius', 'customer', id] as const,
};

export interface SessionParams {
  state: 'online' | 'all';
  search: string;
  from?: string;
  to?: string;
  page: number;
  perPage: number;
}

export interface UsageParams {
  from: string;
  to: string;
  group: 'day' | 'month';
}

export interface AuthLogParams {
  reply: '' | 'Access-Accept' | 'Access-Reject';
  search: string;
  page: number;
  perPage: number;
}

/** GET /v1/radius/status — KPIs + a live Status-Server probe of FreeRADIUS. */
export function useRadiusStatus() {
  return useQuery({
    queryKey: radiusKeys.status,
    queryFn: async ({ signal }) =>
      camel<RadiusStatus>(await http.get<unknown>(`${BASE}/status`, undefined, signal)),
    refetchInterval: 30_000,
  });
}

export function useRadiusSettings(enabled = true) {
  return useQuery({
    queryKey: radiusKeys.settings,
    enabled,
    queryFn: async ({ signal }) =>
      camel<RadiusSettings>(await http.get<unknown>(`${BASE}/settings`, undefined, signal)),
  });
}

export function useNasList() {
  return useQuery({
    queryKey: radiusKeys.nas,
    queryFn: async ({ signal }) =>
      camel<Nas[]>(await http.get<unknown>(`${BASE}/nas`, undefined, signal)),
  });
}

/** GET /v1/radius/sessions — online (default) or the history in a date range. */
export function useRadiusSessions(p: SessionParams) {
  return useQuery({
    queryKey: radiusKeys.sessions(p),
    queryFn: async ({ signal }) =>
      camel<Paged<RadiusSession>>(
        await http.get<unknown>(
          `${BASE}/sessions`,
          {
            state: p.state,
            search: p.search || undefined,
            from: p.from || undefined,
            to: p.to || undefined,
            page: p.page,
            per_page: p.perPage,
          },
          signal,
        ),
      ),
    placeholderData: keepPreviousData,
    refetchInterval: p.state === 'online' ? 30_000 : false,
  });
}

export function useRadiusUsage(p: UsageParams) {
  return useQuery({
    queryKey: radiusKeys.usage(p),
    queryFn: async ({ signal }) =>
      camel<UsageReport>(await http.get<unknown>(`${BASE}/usage`, { ...p }, signal)),
    placeholderData: keepPreviousData,
  });
}

export function useRadiusAuthLog(p: AuthLogParams) {
  return useQuery({
    queryKey: radiusKeys.authLog(p),
    queryFn: async ({ signal }) =>
      camel<Paged<AuthLogRow>>(
        await http.get<unknown>(
          `${BASE}/auth-log`,
          {
            reply: p.reply || undefined,
            search: p.search || undefined,
            page: p.page,
            per_page: p.perPage,
          },
          signal,
        ),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCoaLog() {
  return useQuery({
    queryKey: radiusKeys.coaLog,
    queryFn: async ({ signal }) =>
      camel<CoaLogRow[]>(await http.get<unknown>(`${BASE}/coa-log`, undefined, signal)),
  });
}

/** GET /v1/radius/customers/{id} — rows FreeRADIUS holds + sessions, for the customer page. */
export function useCustomerRadius(customerId: string, enabled = true) {
  return useQuery({
    queryKey: radiusKeys.customer(customerId),
    queryFn: async ({ signal }) =>
      camel<CustomerRadiusView>(
        await http.get<unknown>(`${BASE}/customers/${customerId}`, undefined, signal),
      ),
    enabled: enabled && Boolean(customerId),
    retry: false,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: radiusKeys.all });
}

export function useSaveRadiusSettings() {
  const invalidate = useInvalidate();
  return useMutation({
    meta: { silent: true },
    mutationFn: async (v: RadiusSettingsValues) =>
      camel<RadiusSettings>(
        await http.put<unknown>(`${BASE}/settings`, {
          enabled: v.enabled,
          server_host: v.serverHost.trim() || null,
          auth_port: v.authPort,
          acct_port: v.acctPort,
          expired_action: v.expiredAction,
          expired_pool: v.expiredPool.trim() || null,
          simultaneous_use: v.simultaneousUse,
          interim_interval: v.interimInterval,
        }),
      ),
    onSuccess: invalidate,
  });
}

function nasBody(v: NasFormValues, editing: boolean) {
  return {
    router_id: v.routerId ? Number(v.routerId) : null,
    nasname: v.nasname.trim(),
    shortname: v.shortname.trim() || null,
    // Editing with an empty secret keeps the stored one.
    secret: editing && !v.secret ? undefined : v.secret,
    coa_port: v.coaPort,
    description: v.description.trim() || null,
    ...(editing ? { status: v.status } : {}),
  };
}

export function useSaveNas() {
  const invalidate = useInvalidate();
  return useMutation({
    meta: { silent: true },
    mutationFn: async ({ id, values }: { id?: number; values: NasFormValues }) =>
      camel<Nas>(
        id
          ? await http.put<unknown>(`${BASE}/nas/${id}`, nasBody(values, true))
          : await http.post<unknown>(`${BASE}/nas`, nasBody(values, false)),
      ),
    onSuccess: invalidate,
  });
}

export function useDeleteNas() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/nas/${id}`),
    onSuccess: invalidate,
  });
}

/** POST /v1/radius/nas/{id}/configure — queues /radius add + PPP AAA + incoming CoA on the router. */
export function useConfigureNas() {
  return useMutation({
    mutationFn: (id: number) => http.post<unknown>(`${BASE}/nas/${id}/configure`),
  });
}

export function useDisconnectSession() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (radacctid: number) =>
      camel<CoaResult>(await http.post<unknown>(`${BASE}/sessions/${radacctid}/disconnect`)),
    onSuccess: invalidate,
  });
}

export function useSyncAll() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async () => camel<SyncResult>(await http.post<unknown>(`${BASE}/sync`)),
    onSuccess: invalidate,
  });
}

export function useSyncCustomer() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (customerId: string) =>
      camel<CustomerSyncResult>(await http.post<unknown>(`${BASE}/customers/${customerId}/sync`)),
    onSuccess: invalidate,
  });
}

export function useDisconnectCustomer() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (customerId: string) =>
      camel<CoaResult>(await http.post<unknown>(`${BASE}/customers/${customerId}/disconnect`)),
    onSuccess: invalidate,
  });
}

/** POST /v1/radius/customers/{id}/speed — CoA now + an override that survives reconnects. */
export function useChangeSpeed() {
  const invalidate = useInvalidate();
  return useMutation({
    meta: { silent: true },
    mutationFn: async ({ customerId, values }: { customerId: string; values: SpeedFormValues }) =>
      camel<CoaResult>(
        await http.post<unknown>(`${BASE}/customers/${customerId}/speed`, {
          rate_limit: `${values.upload}/${values.download}`,
          minutes: values.minutes || undefined,
          reason: values.reason.trim() || undefined,
        }),
      ),
    onSuccess: invalidate,
  });
}

export function useClearSpeed() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (customerId: string) =>
      camel<CoaResult>(await http.delete<unknown>(`${BASE}/customers/${customerId}/speed`)),
    onSuccess: invalidate,
  });
}
