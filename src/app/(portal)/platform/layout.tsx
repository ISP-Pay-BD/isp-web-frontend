'use client';

import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { PortalPageMotion } from '@/components/layout/PortalPageMotion';
import { AuthGuard } from '@/features/shared/permission';

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell portal="platform">
      <AuthGuard allowedRoles={['super_admin']}>
        <PortalPageMotion>{children}</PortalPageMotion>
      </AuthGuard>
    </AppShell>
  );
}
