import { apiClient } from '../client';

/** `GET /api/v1/me/access` (permission-v2 PLAN §4.1). */
export interface AccessMenuItem {
  id: string;
  name: string;
  name_bn?: string | null;
  icon?: string | null;
  basePermission: string;
  href?: string | null;
  app_route?: string | null;
  count?: number | null;
  /** Shown only while the subscription is expired. */
  expired_only?: boolean;
  /** Stays visible while the subscription is expired. */
  keep_when_expired?: boolean;
  children?: AccessMenuItem[];
}

export interface AccessMenuGroup {
  id: string;
  label: string;
  label_bn?: string | null;
  items: AccessMenuItem[];
}

export interface AccessData {
  version: string;
  portal: 'platform' | 'admin' | 'reseller' | 'employee' | 'customer';
  user: { id: number; name: string; role_label: string; tenant_id: number | null };
  scope: { type: 'tenant' | 'pop_subtree' | 'self'; pop_id?: number | null };
  permissions: Record<string, boolean>;
  menu: AccessMenuGroup[];
}

/** Returns `null` for `304 Not Modified`: what the caller holds for `version` is still current. */
export async function fetchAccess(version: string | null): Promise<AccessData | null> {
  const res = await apiClient.get<{ data: AccessData }>('/v1/me/access', {
    headers: version ? { 'If-None-Match': `"${version}"` } : {},
    validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
  });
  if (res.status === 304) return null;
  const data = res.data?.data;
  if (!data?.version || !data.permissions) throw new Error('Malformed access response');
  return data;
}
