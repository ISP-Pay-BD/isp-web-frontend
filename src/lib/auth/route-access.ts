import type { UserRole, UserStatus } from '@/types/auth';

export const ROLE_HOME: Record<UserRole, string> = {
  user: '/customer/dashboard',
  admin: '/admin/dashboard',
  resellerAdmin: '/admin/dashboard',
  employee: '/employee/dashboard',
  super_admin: '/platform/dashboard',
};

export const ROLE_PREFIX: Record<UserRole, string> = {
  user: '/customer',
  admin: '/admin',
  resellerAdmin: '/admin',
  employee: '/employee',
  super_admin: '/platform',
};

/** Paths allowed when subscription is expired (inactive) */
export const EXPIRED_ALLOWED_PREFIXES: Record<UserRole, string[]> = {
  admin: ['/admin/packages', '/admin/subscription', '/admin/payment'],
  resellerAdmin: ['/admin/subscription', '/admin/payment'],
  user: ['/customer/packages', '/customer/subscription', '/customer/payments'],
  employee: [
    '/employee/dashboard',
    '/employee/salaries',
    '/employee/advance-salary',
    '/employee/profile',
  ],
  super_admin: ['/platform'],
};

export function getRoleForPath(pathname: string): UserRole | null {
  if (pathname.startsWith('/platform')) return 'super_admin';
  if (pathname.startsWith('/admin')) return null;
  if (pathname.startsWith('/customer')) return 'user';
  if (pathname.startsWith('/employee')) return 'employee';
  return null;
}

/** Admin routes that are tenant-admin only and must be blocked for resellerAdmin. */
export const RESELLER_BLOCKED_PREFIXES = [
  '/admin/inventory',
  '/admin/purchase',
  '/admin/user-access',
  '/admin/wallet',
  '/admin/recycle-bin',
  '/admin/developers',
  '/admin/pop/package-profit',
  '/admin/reports/btrc',
  '/admin/reports/usage',
  '/admin/collections/cashbook',
  // L4: tenant-wide billing config, dunning / usage-alert rules and general
  // settings now return 403 to resellers on the API.
  '/admin/billing/policies',
  '/admin/billing/tax',
  '/admin/billing/deposits',
  '/admin/billing/dunning',
  '/admin/payments/credits',
  '/admin/contracts',
  '/admin/notifications/usage-alerts',
  '/admin/settings',
];

export function isResellerBlockedPath(pathname: string): boolean {
  return RESELLER_BLOCKED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isRoleAllowedForPrefix(role: UserRole, pathname: string): boolean {
  if (role === 'employee' && (pathname.startsWith('/employee') || pathname.startsWith('/admin'))) {
    return true;
  }
  const prefix = ROLE_PREFIX[role];
  return pathname.startsWith(prefix);
}

export function isExpiredPathAllowed(role: UserRole, pathname: string): boolean {
  const allowed = EXPIRED_ALLOWED_PREFIXES[role] ?? [];
  return allowed.some((prefix) => pathname.startsWith(prefix));
}

export function getExpiredRedirect(role: UserRole): string {
  switch (role) {
    case 'admin':
    case 'resellerAdmin':
      return '/admin/subscription';
    case 'user':
      return '/customer/subscription';
    default:
      return ROLE_HOME[role];
  }
}

export function canAccessPath(
  role: UserRole,
  status: UserStatus,
  pathname: string,
): { allowed: boolean; reason?: 'unauthenticated' | 'wrong_role' | 'expired' } {
  if (!isRoleAllowedForPrefix(role, pathname)) {
    return { allowed: false, reason: 'wrong_role' };
  }

  if (role === 'resellerAdmin' && isResellerBlockedPath(pathname)) {
    return { allowed: false, reason: 'wrong_role' };
  }

  if (status === 'inactive' && !isExpiredPathAllowed(role, pathname)) {
    return { allowed: false, reason: 'expired' };
  }

  return { allowed: true };
}

export function getPostLoginRedirect(role: UserRole, redirectUrl?: string | null): string {
  const home = ROLE_HOME[role] ?? '/login';
  if (!redirectUrl || !redirectUrl.startsWith('/')) {
    return home;
  }
  if (
    redirectUrl.startsWith('/login') ||
    redirectUrl.startsWith('/register') ||
    redirectUrl.startsWith('/forgot-password') ||
    redirectUrl.startsWith('/403') ||
    redirectUrl.startsWith('/404') ||
    redirectUrl.startsWith('/500')
  ) {
    return home;
  }
  if (!isRoleAllowedForPrefix(role, redirectUrl)) {
    return home;
  }
  return redirectUrl;
}
