/** Wire shapes of `/api/v1/access/*` (permission-v2 PLAN §4.3), camel-cased by `api.ts`. */

export type ScopeType = 'tenant' | 'pop_subtree' | 'self';

export interface AccessScope {
  type: ScopeType;
  pop_id?: number | null;
}

export interface CatalogPermission {
  code: string;
  group: string;
  module: string;
  action: string;
  moduleLabelEn: string;
  moduleLabelBn: string;
  labelEn: string;
  labelBn: string;
  dependsOn: string[];
  platformOnly: boolean;
  /** Portals whose logins can hold it; empty = not said, so any. */
  portals: string[];
}

export interface AccessTemplate {
  id: number;
  name: string;
  description: string;
  portal: string;
  /** System templates cannot be renamed or deleted. */
  isSystem: boolean;
  /** Permissions can be changed (false for "Owner"). */
  editable: boolean;
  /** Not a system template and nobody holds it. */
  deletable: boolean;
  users: number;
  permissions: string[];
}

export interface AccessUser {
  id: number;
  name: string;
  email: string;
  /** Login role (`users.role`): a label only, never a permission. */
  loginRole: string;
  roleId: number | null;
  roleName: string | null;
  scope: AccessScope | null;
}

/** Where an effective permission comes from. */
export type PermissionSource = 'role' | 'grant' | 'dependency' | 'grant_dependency';

export interface EffectivePermission {
  code: string;
  source: PermissionSource;
}

export interface AccessUserDetail extends AccessUser {
  /** The scope follows the login's POP binding (no explicit one saved). */
  scopeAuto: boolean;
  grants: string[];
  denies: string[];
  effective: EffectivePermission[];
}

/** Body of `PUT /access/users/{id}`: a field left out stays as it is; `scope: null` = automatic. */
export interface UserAccessInput {
  role_id?: number | null;
  scope?: AccessScope | null;
  grants?: string[];
  denies?: string[];
}

export interface AuditEntry {
  id: number;
  createdAt: string;
  actorName: string;
  targetUserId: number | null;
  targetRoleId: number | null;
  action: string;
  before: unknown;
  after: unknown;
}
