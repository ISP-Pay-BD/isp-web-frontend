'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { PortalError } from '@/components/shared/PortalError';
import { RoutePermissionGuard } from '@/lib/permissions';
import { useAccessStore } from '@/stores/access-store';
import { useAccessSync } from '../hooks/useAccessSync';
import { useAuthStore } from '@/stores/auth-store';
import type { UserRole } from '@/types/auth';
import { canAccessPath, getExpiredRedirect, ROLE_HOME } from '@/lib/auth/route-access';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { useAuthHydrated } from '@/hooks/use-auth-hydrated';

interface AuthGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authReady = useAuthStore((s) => s.authReady);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  const signedIn = hydrated && isAuthenticated && authReady && !!user && allowedRoles.includes(user.role);
  useAccessSync(signedIn, pathname);
  const accessStatus = useAccessStore((s) => s.status);

  useEffect(() => {
    if (!hydrated) return;

    if (!isAuthenticated || !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    if (!authReady) {
      void restoreSession();
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace('/403');
      return;
    }

    const access = canAccessPath(user.role, user.status, pathname);
    if (!access.allowed) {
      if (access.reason === 'expired') {
        router.replace(`${getExpiredRedirect(user.role)}?expired=1`);
        return;
      }
      router.replace('/403');
    }
  }, [hydrated, isAuthenticated, user, authReady, restoreSession, allowedRoles, pathname, router]);

  if (!hydrated || !isAuthenticated || !user || !authReady) {
    return <PageSkeleton variant="dashboard" rows={6} />;
  }

  if (!allowedRoles.includes(user.role) || !canAccessPath(user.role, user.status, pathname).allowed) {
    return <PageSkeleton variant="dashboard" rows={6} />;
  }

  if (accessStatus === 'error') {
    return (
      <PortalError
        error={new Error('Could not load permissions')}
        reset={() => void useAccessStore.getState().refresh({ force: true })}
        homeHref={ROLE_HOME[user.role]}
      />
    );
  }

  // Nothing below renders (and no page query runs) until `/me/access` has answered.
  if (accessStatus !== 'ready') return <PageSkeleton variant="dashboard" rows={6} />;

  return <RoutePermissionGuard>{children}</RoutePermissionGuard>;
}
