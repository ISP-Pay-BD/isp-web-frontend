'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { useAccessStore } from '@/stores/access-store';
import { isAllowed, permissionForPath, type RouteRule } from './route-permissions';

interface RequirePermissionProps {
  /** `undefined` (nothing declared) is denied. */
  code: RouteRule | undefined;
  children: ReactNode;
}

/** Renders children only with the permission; otherwise goes to `/403`, also when it is revoked while open. */
export function RequirePermission({ code, children }: RequirePermissionProps) {
  const router = useRouter();
  const ready = useAccessStore((s) => s.status === 'ready');
  const allowed = useAccessStore((s) => isAllowed(code, s.permissions));

  useEffect(() => {
    if (ready && !allowed) router.replace('/403');
  }, [ready, allowed, router]);

  return ready && allowed ? <>{children}</> : <PageSkeleton variant="dashboard" rows={6} />;
}

/** The portal layouts' guard (via `AuthGuard`): the permission comes from `route-permissions/`. */
export function RoutePermissionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <RequirePermission code={permissionForPath(pathname)}>{children}</RequirePermission>;
}
