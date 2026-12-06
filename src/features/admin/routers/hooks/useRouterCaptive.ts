import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { routerKeys } from './useRouters';

/** One entry of the router's `expired_clients` address list. */
export interface ExpiredClient {
  id: string;
  address: string;
  comment: string;
}

/** GET /v1/routers/{id}/captive-portal-status — read live from the router (PHP captivePortalStatus). */
export interface CaptiveStatus {
  status: 'success' | 'error';
  message?: string;
  captive_portal_enabled?: boolean;
  proxy_enabled?: boolean;
  proxy_port?: number;
  proxy_rule_active?: boolean;
  redirect_url?: string;
  nat_active?: boolean;
  dns_count?: number;
  expired_count?: number;
  expired_clients?: ExpiredClient[];
}

export interface CaptiveSettingsValues {
  captive_portal_enabled: string | null;
  captive_portal_url: string | null;
  captive_portal_proxy_port: number | null;
  captive_portal_allowed_domains: string | null;
  captive_portal_dns_ip: string | null;
}

/** GET /v1/routers/{id}/captive-settings — stored per-router overrides + the values in effect. */
export interface CaptiveSettings {
  override: CaptiveSettingsValues;
  effective: {
    captive_portal_enabled: boolean;
    captive_portal_url: string;
    captive_portal_proxy_port: number;
    captive_portal_allowed_domains: string;
    captive_portal_dns_ip: string | null;
  };
}

/** A router-side action answered PHP-style: HTTP 200 with `status` + `message`. */
export interface CaptiveActionResult {
  status: 'success' | 'error';
  message: string;
}

const captiveKey = (id: string) => [...routerKeys.detail(id), 'captive'] as const;

/** Live status is only read on demand — every call opens a RouterOS session. */
export function useCaptiveStatus(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...captiveKey(id), 'status'],
    queryFn: ({ signal }) => http.get<CaptiveStatus>(`/v1/routers/${id}/captive-portal-status`, undefined, signal),
    enabled: Boolean(id) && enabled,
    retry: false,
    staleTime: 15_000,
  });
}

export function useCaptiveSettings(id: string) {
  return useQuery({
    queryKey: [...captiveKey(id), 'settings'],
    queryFn: ({ signal }) => http.get<CaptiveSettings>(`/v1/routers/${id}/captive-settings`, undefined, signal),
    enabled: Boolean(id),
  });
}

export interface CaptiveSettingsInput {
  captive_portal_enabled: 'inherit' | 'yes' | 'no';
  captive_portal_url: string;
  captive_portal_proxy_port: number | null;
  captive_portal_allowed_domains: string;
  captive_portal_dns_ip: string;
}

/** PUT /v1/routers/{id} with only the captive fields; an empty value inherits the default. */
export function useSaveCaptiveSettings(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: CaptiveSettingsInput) =>
      http.put<unknown>(`/v1/routers/${id}`, {
        captive_portal_enabled: values.captive_portal_enabled === 'inherit' ? '' : values.captive_portal_enabled,
        captive_portal_url: values.captive_portal_url,
        captive_portal_proxy_port: values.captive_portal_proxy_port ?? 0,
        captive_portal_allowed_domains: values.captive_portal_allowed_domains,
        captive_portal_dns_ip: values.captive_portal_dns_ip,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: captiveKey(id) }),
  });
}

/** Add one IP to `expired_clients` (PHP captivePortalBlock). */
export function useCaptiveBlock(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { address: string; comment?: string }) =>
      http.post<CaptiveActionResult>(`/v1/routers/${id}/captive-portal-block`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...captiveKey(id), 'status'] }),
  });
}

/** Remove one entry (by list id, else by address) and refresh that PPP session (PHP captivePortalUnblock). */
export function useCaptiveUnblock(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { address?: string; id?: string }) =>
      http.post<CaptiveActionResult>(`/v1/routers/${id}/captive-portal-unblock`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...captiveKey(id), 'status'] }),
  });
}

/** Queued router jobs: install / remove the captive portal, disable RADIUS for PPP. */
export function useRouterJob(id: string, path: 'setup-expired-profile' | 'reset-expired-profile' | 'disable-radius') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<unknown>(`/v1/routers/${id}/${path}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: captiveKey(id) }),
  });
}
