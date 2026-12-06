import { http, saveBlob } from '@/lib/api/client';
import { num, str } from '@/lib/api/case';
import type { AdminCreateValues, AdminEditValues } from '../schemas/admin.schema';

type Raw = Record<string, unknown>;

const nullable = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
const rows = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);

export interface AdminDetails {
  admin: {
    id: string;
    name: string;
    email: string;
    mobile: string;
    username: string;
    status: 'active' | 'inactive';
    tenantId: string | null;
    tenantSlug: string | null;
    organizationName: string | null;
    packageId: string | null;
    packageName: string | null;
    planType: string | null;
    subscriptionStatus: string | null;
    lastRenewed: string | null;
    willExpire: string | null;
    trialEndsAt: string | null;
    lastLoginAt: string | null;
    createdAt: string | null;
  };
  customerStats: { total: number; active: number; inactive: number; routers: number };
  payments: { id: string; amount: number; status: string; method: string; createdAt: string | null }[];
  funding: { id: string; amount: number; type: string; note: string; createdAt: string | null }[];
  auditLogs: { id: string; action: string; meta: string; createdAt: string | null }[];
}

/** Contract N3 — GET /v1/platform/admins/{id} (PHP `Admin::details`). */
export function mapAdminDetails(raw: unknown): AdminDetails {
  const d = (raw ?? {}) as Raw;
  const a = (d.admin ?? {}) as Raw;
  const s = (d.customer_stats ?? {}) as Raw;
  return {
    admin: {
      id: str(a.id),
      name: str(a.name),
      email: str(a.email),
      mobile: str(a.mobile ?? a.phone),
      username: str(a.username),
      status: str(a.status) === 'active' ? 'active' : 'inactive',
      tenantId: nullable(a.tenant_id),
      tenantSlug: nullable(a.tenant_slug),
      organizationName: nullable(a.organization_name),
      packageId: nullable(a.package_id),
      packageName: nullable(a.package_name),
      planType: nullable(a.plan_type),
      subscriptionStatus: nullable(a.subscription_status),
      lastRenewed: nullable(a.last_renewed),
      willExpire: nullable(a.will_expire),
      trialEndsAt: nullable(a.trial_ends_at),
      lastLoginAt: nullable(a.last_login_at),
      createdAt: nullable(a.created_at),
    },
    customerStats: { total: num(s.total), active: num(s.active), inactive: num(s.inactive), routers: num(s.routers) },
    payments: rows(d.payments).map((p) => ({
      id: str(p.id),
      amount: num(p.amount),
      status: str(p.status),
      method: str(p.method ?? p.paid_via),
      createdAt: nullable(p.created_at),
    })),
    funding: rows(d.funding).map((f) => ({
      id: str(f.id),
      amount: num(f.amount),
      type: str(f.type),
      note: str(f.note),
      createdAt: nullable(f.created_at),
    })),
    auditLogs: rows(d.audit_logs).map((l) => ({
      id: str(l.id),
      action: str(l.action),
      meta: l.meta && typeof l.meta === 'object' ? JSON.stringify(l.meta) : str(l.meta),
      createdAt: nullable(l.created_at),
    })),
  };
}

function optional(v: string): string | undefined {
  const t = v.trim();
  return t === '' ? undefined : t;
}

export const adminsApi = {
  create: (v: AdminCreateValues) =>
    http.post<Raw>('/v1/platform/admins', {
      tenant_id: Number(v.tenantId),
      name: v.name.trim(),
      email: v.email.trim(),
      username: optional(v.username),
      password: v.password,
    }),

  update: (id: string, v: AdminEditValues) =>
    http.patch<Raw>(`/v1/platform/admins/${id}`, {
      name: v.name.trim(),
      email: v.email.trim(),
      username: optional(v.username),
      password: v.password === '' ? undefined : v.password,
    }),

  setStatus: (id: string, status: 'active' | 'inactive') => http.patch<Raw>(`/v1/platform/admins/${id}`, { status }),

  remove: (id: string) => http.delete<Raw>(`/v1/platform/admins/${id}`),

  details: async (id: string, signal?: AbortSignal): Promise<AdminDetails> =>
    mapAdminDetails(await http.get<unknown>(`/v1/platform/admins/${id}`, undefined, signal)),

  updateSubscription: (id: string, body: Record<string, string>) =>
    http.put<Raw>(`/v1/platform/admins/${id}/subscription`, body),

  /** Contract N4 — CSV of active connected customers across tenants (or one admin's tenant). */
  exportActiveCustomers: async (adminId?: string) => {
    const { blob, filename } = await http.download(
      '/v1/platform/admins/export-active-customers',
      adminId ? { admin_id: adminId } : undefined,
    );
    saveBlob(blob, filename ?? 'active_customers.csv');
  },
};
