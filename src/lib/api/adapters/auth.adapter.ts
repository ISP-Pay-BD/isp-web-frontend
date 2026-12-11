import type { User, UserRole, UserStatus } from '@/types/auth';

export interface BackendAuthData {
  user_id: number | string;
  name?: string;
  user_name?: string;
  email?: string;
  mobile?: string;
  phone?: string;
  role?: string;
  user_role?: string;
  status?: string;
  tenant_id?: number | string;
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

export function transformBackendAuthUser(data: BackendAuthData): User {
  const rawRole = (data.role || data.user_role || '').trim();

  const roleNormalized: UserRole = (
    ['super_admin', 'admin', 'resellerAdmin', 'employee', 'user'].includes(rawRole)
      ? rawRole
      : rawRole === 'customer'
        ? 'user'
        : 'employee'
  ) as UserRole; // unknown staff designations get the least-privileged portal

  return {
    id: String(data.user_id),
    name:
      data.name || data.user_name || (roleNormalized === 'super_admin' ? 'Super Admin' : 'User'),
    email: data.email || '',
    phone: data.mobile || data.phone || '',
    role: roleNormalized,
    status: (data.status?.toLowerCase() === 'inactive' ? 'inactive' : 'active') as UserStatus,
    tenantId: data.tenant_id === undefined || data.tenant_id === null ? '' : String(data.tenant_id),
  };
}
