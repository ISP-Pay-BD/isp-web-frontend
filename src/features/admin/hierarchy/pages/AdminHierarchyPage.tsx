'use client';

import { HierarchyExplorer } from '@/features/shared/hierarchy';
import { useAccessStore } from '@/stores/access-store';
import { useAuthStore } from '@/stores/auth-store';
import { useTranslations } from '@/i18n/locale-context';

export function AdminHierarchyPage() {
  const t = useTranslations();
  const portal = useAccessStore((s) => s.portal);
  const userId = useAuthStore((s) => s.user?.id);
  const isReseller = portal === 'reseller';

  return (
    <HierarchyExplorer
      scope={isReseller ? 'reseller' : 'admin'}
      resellerId={isReseller && userId ? String(userId) : undefined}
      breadcrumb={[
        { label: t('admin.customers.list.breadcrumbAdmin', 'Admin'), url: '/admin/dashboard' },
        { label: t('nav.hierarchy', 'Hierarchy') },
      ]}
    />
  );
}
