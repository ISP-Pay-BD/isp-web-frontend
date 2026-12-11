'use client';

import { PageHeader } from '@/components/shared/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/lib/permissions';
import { useTranslations } from '@/i18n/locale-context';
import { useAccessStore } from '@/stores/access-store';
import { AuditTab } from '../components/AuditTab';
import { RolesTab } from '../components/RolesTab';
import { UsersTab } from '../components/UsersTab';

const PORTALS = {
  admin: ['employee', 'reseller', 'admin', 'customer'],
  platform: ['platform'],
};

export function UserAccessPage({ portal = 'admin' }: { portal?: 'admin' | 'platform' }) {
  const t = useTranslations();
  const canManage = useCan()('Access.Manage');
  // The server lets only a tenant-wide manager edit templates or read the log.
  const tenantWide = useAccessStore((s) => s.scope?.type === 'tenant');

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('admin.userAccess.title', 'User access')}
        subtitle={t('admin.userAccess.subtitle', 'Permission templates, who holds them, and every change.')}
        breadcrumb={[
          portal === 'platform'
            ? { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' }
            : { label: t('common.crumb.admin', 'Admin'), href: '/admin/dashboard' },
          { label: t('admin.userAccess.title', 'User access') },
        ]}
      />
      <Tabs defaultValue="templates">
        <TabsList>
          <TabsTrigger value="templates">{t('admin.userAccess.tab.templates', 'Templates')}</TabsTrigger>
          <TabsTrigger value="users">{t('admin.userAccess.tab.users', 'Users')}</TabsTrigger>
          {tenantWide ? (
            <TabsTrigger value="audit">{t('admin.userAccess.tab.audit', 'Audit log')}</TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="templates">
          <RolesTab canEdit={canManage && tenantWide} portals={PORTALS[portal]} />
        </TabsContent>
        <TabsContent value="users">
          <UsersTab canEdit={canManage} portal={portal} />
        </TabsContent>
        {tenantWide ? (
          <TabsContent value="audit">
            <AuditTab />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
