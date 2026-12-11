import { apiClient, http } from '@/lib/api/client';

export interface DnsRecord {
  type: string;
  name: string;
  value: string;
}

export interface TenantDomain {
  domain: string | null;
  status: 'pending' | 'failed' | 'verified' | 'active' | null;
  message: string | null;
  verified: boolean;
  checked_at: string | null;
  subdomain: string;
  portal_url: string;
  records: DnsRecord[];
}

const url = (id: string) => `/v1/platform/tenants/${id}/domain`;

export const domainApi = {
  get: (id: string, signal?: AbortSignal) => http.get<TenantDomain>(url(id), undefined, signal),
  set: (id: string, domain: string | null) => http.put<TenantDomain>(url(id), { domain }),
  /** Issuing a certificate can take far longer than the default request timeout. */
  check: async (id: string) => {
    await apiClient.post(`${url(id)}/check`, {}, { timeout: 180_000 });
  },
};
