import { http } from '@/lib/api/client';
import type {
  AccessScope,
  AccessTemplate,
  AccessUser,
  AccessUserDetail,
  AuditEntry,
  CatalogPermission,
  PermissionSource,
  UserAccessInput,
} from './types';

/** `/api/v1/access/*` (isppaybd_rust `modules/access/api.rs`). */

type Raw = Record<string, unknown>;

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
const strings = (v: unknown) => (Array.isArray(v) ? v.map(str) : []);
const rows = (v: unknown): Raw[] => (Array.isArray((v as Raw | null)?.items) ? ((v as Raw).items as Raw[]) : []);

function toPermission(p: Raw): CatalogPermission {
  return {
    code: str(p.code),
    group: str(p.group),
    module: str(p.module),
    action: str(p.action),
    moduleLabelEn: str(p.module_label_en ?? p.module),
    moduleLabelBn: str(p.module_label_bn ?? p.module),
    labelEn: str(p.label_en ?? p.action),
    labelBn: str(p.label_bn ?? p.action),
    dependsOn: strings(p.depends_on),
    platformOnly: p.platform_only === true,
    portals: strings(p.portals),
  };
}

function toTemplate(r: Raw): AccessTemplate {
  return {
    id: Number(r.id),
    name: str(r.name),
    description: str(r.description),
    portal: str(r.portal),
    isSystem: r.is_system === true,
    editable: r.editable === true,
    deletable: r.deletable === true,
    users: Number(r.users ?? 0),
    permissions: strings(r.permissions),
  };
}

const toScope = (v: unknown): AccessScope | null => {
  const s = v as Raw | null | undefined;
  return s?.type ? { type: s.type as AccessScope['type'], pop_id: num(s.pop_id) } : null;
};

function toUser(u: Raw): AccessUser {
  return {
    id: Number(u.id ?? u.user_id),
    name: str(u.name),
    email: str(u.email),
    loginRole: str(u.role),
    roleId: num(u.role_id),
    roleName: str(u.role_name) || null,
    scope: toScope(u.scope),
  };
}

export const accessApi = {
  catalog: async (signal?: AbortSignal): Promise<CatalogPermission[]> =>
    rows(await http.get('/v1/access/catalog', undefined, signal)).map(toPermission),

  roles: async (signal?: AbortSignal): Promise<AccessTemplate[]> =>
    rows(await http.get('/v1/access/roles', undefined, signal)).map(toTemplate),

  createRole: async (body: { name: string; description: string; portal: string }): Promise<AccessTemplate> =>
    toTemplate(await http.post<Raw>('/v1/access/roles', { ...body, permissions: [] })),

  updateRole: (id: number, body: { name: string; description: string }) => http.patch(`/v1/access/roles/${id}`, body),

  deleteRole: (id: number) => http.delete(`/v1/access/roles/${id}`),

  setRolePermissions: (id: number, permissions: string[]) =>
    http.put(`/v1/access/roles/${id}/permissions`, { permissions }),

  users: async (params: { search?: string; role_id?: number; page: number }, signal?: AbortSignal) => {
    const page = await http.getPage<Raw>('/v1/access/users', params, { signal });
    return { items: page.items.map(toUser), total: page.meta.total, perPage: page.meta.perPage };
  },

  user: async (id: number, signal?: AbortSignal): Promise<AccessUserDetail> => {
    const d = await http.get<Raw>(`/v1/access/users/${id}`, undefined, signal);
    // `effective` in this answer holds the old codes; `permissions` is the new list with sources.
    const effective = Array.isArray(d.permissions) ? (d.permissions as Raw[]) : [];
    return {
      ...toUser(d),
      scopeAuto: d.scope_auto === true,
      grants: strings(d.grants),
      denies: strings(d.denies),
      effective: effective.map((e) => ({ code: str(e.code), source: str(e.source) as PermissionSource })),
    };
  },

  saveUser: (id: number, input: UserAccessInput) => http.put(`/v1/access/users/${id}`, input),

  audit: async (params: { user_id?: number; page: number }, signal?: AbortSignal) => {
    const page = await http.getPage<Raw>('/v1/access/audit', params, { signal });
    return {
      total: page.meta.total,
      perPage: page.meta.perPage,
      items: page.items.map(
        (a): AuditEntry => ({
          id: Number(a.id),
          createdAt: str(a.created_at),
          actorName: str(a.actor_name) || `#${str(a.actor_user_id)}`,
          targetUserId: num(a.target_user_id),
          targetRoleId: num(a.target_role_id),
          action: str(a.action),
          before: a.before ?? null,
          after: a.after ?? null,
        }),
      ),
    };
  },

  /** For the POP picker of a `pop_subtree` scope. */
  pops: async (signal?: AbortSignal): Promise<{ id: number; name: string }[]> => {
    const page = await http.getPage<Raw>('/v1/pops', { per_page: 100 }, { signal });
    return page.items.map((p) => ({ id: Number(p.id), name: str(p.name ?? p.pop_name) || `#${str(p.id)}` }));
  },
};
