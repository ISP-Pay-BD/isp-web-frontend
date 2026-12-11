'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { CalendarClock, Download, Eye, LogIn, MoreVertical, Pencil, Plus, Power, ShieldCheck, Trash2, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { transformBackendAuthUser } from '@/lib/api/adapters/auth.adapter';
import { startImpersonation } from '@/lib/auth/start-impersonation';
import { PlatformPageHeader, platformDate, platformDateTime } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataTable } from '@/features/shared/data-table';
import type { PlatformAdminUser } from '@/features/platform/types';
import { useTranslations } from '@/i18n/locale-context';
import { planTypeLabel, statusLabel } from '../lib/labels';
import { AdminFormDialog } from '../components/AdminFormDialog';
import { AdminSubscriptionDialog, type SubscriptionTarget } from '../components/AdminSubscriptionDialog';
import { useDeleteAdmin, useExportActiveCustomers, useSetAdminStatus } from '../hooks/use-admin-management';
import { Can } from '@/lib/permissions';

const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-xs';

export function AdminsListPage() {
  const t = useTranslations();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [loginTarget, setLoginTarget] = useState<PlatformAdminUser | null>(null);
  const [formTarget, setFormTarget] = useState<PlatformAdminUser | 'new' | null>(null);
  const [subTarget, setSubTarget] = useState<SubscriptionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlatformAdminUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<PlatformAdminUser | null>(null);
  const setAdminStatus = useSetAdminStatus();
  const deleteAdmin = useDeleteAdmin();
  const exportCsv = useExportActiveCustomers();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'admins', 'list', { page, pageSize, search, role, status }],
    queryFn: ({ signal }) => platformService.getAdmins({ page, perPage: pageSize, search, role, status }, signal),
    placeholderData: keepPreviousData,
  });

  const impersonate = useMutation({
    mutationFn: async (admin: PlatformAdminUser) => {
      const result = await platformService.impersonateAdmin(admin.id);
      const user = transformBackendAuthUser({
        user_id: result.user_id,
        name: result.name,
        email: result.email,
        mobile: result.mobile,
        role: result.role,
        status: result.status,
        tenant_id: result.tenant_id ?? undefined,
      });
      return startImpersonation({ accessToken: result.access_token, displayName: user.name, returnTo: '/platform/admins', user });
    },
    onSuccess: (user) => {
      toast.success(t('platform.admins.list.signedInAs', 'Signed in as {name}', { name: user.name }));
      router.replace('/admin/dashboard');
    },
    onSettled: () => setLoginTarget(null),
  });

  const columns = useMemo<LegacyColumnDef<PlatformAdminUser, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('platform.admins.list.colAdmin', 'Admin'),
        size: 240,
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.name}</div>
            {row.original.organizationName ? (
              <div className="text-xs text-foreground/80">{row.original.organizationName}</div>
            ) : null}
            <div className="text-xs text-muted-foreground">{row.original.email}</div>
            <div className="text-xs font-mono text-muted-foreground">{row.original.phone}</div>
          </div>
        ),
      },
      {
        accessorKey: 'role',
        header: t('platform.admins.list.colRole', 'Role'),
        size: 110,
        cell: ({ row }) => (
          <span className="capitalize">
            {row.original.role === 'super_admin'
              ? t('platform.admins.list.roleSuper', 'Super admin')
              : t('platform.admins.list.roleAdmin', 'Admin')}
          </span>
        ),
      },
      {
        id: 'tenant',
        accessorFn: (row) => row.tenantSlug ?? '',
        header: t('platform.admins.list.colPortal', 'Portal'),
        size: 150,
        cell: ({ row }) =>
          row.original.tenantId ? (
            <Link href={`/platform/tenants/${row.original.tenantId}`} className="text-primary hover:underline font-mono text-xs">
              {row.original.tenantSlug}
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'packageName',
        header: t('platform.admins.list.colPackage', 'Package'),
        size: 150,
        cell: ({ row }) =>
          row.original.role === 'admin' ? (
            <div className="text-xs">
              <div>{row.original.packageName ?? t('platform.admins.list.noPackage', 'No package')}</div>
              {row.original.planType ? (
                <div className="text-xs uppercase text-muted-foreground">{planTypeLabel(t, row.original.planType)}</div>
              ) : null}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'subscriptionStatus',
        header: t('platform.admins.list.colSubscription', 'Subscription'),
        size: 150,
        cell: ({ row }) => {
          const a = row.original;
          if (a.role !== 'admin') return <span className="text-muted-foreground">—</span>;
          const trial = a.trialEndsAt && new Date(a.trialEndsAt.replace(' ', 'T')) > new Date();
          return (
            <div className="text-xs">
              <Badge variant="outline" className="capitalize text-xs">
                {trial ? statusLabel(t, 'trial') : a.subscriptionStatus ? statusLabel(t, a.subscriptionStatus) : t('platform.admins.list.unknown', 'unknown')}
              </Badge>
              {a.willExpire ? <div className="mt-0.5 text-xs text-muted-foreground">{t('platform.admins.list.until', 'until {date}', { date: platformDate(a.willExpire) })}</div> : null}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: t('platform.admins.list.colAccount', 'Account'),
        size: 90,
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'} className="capitalize text-xs">
            {statusLabel(t, row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'lastLoginAt',
        header: t('platform.admins.list.colLastLogin', 'Last Login'),
        size: 140,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.lastLoginAt ? platformDateTime(row.original.lastLoginAt) : t('platform.admins.list.neverLogin', 'Never recorded')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        size: 230,
        enableHiding: false,
        cell: ({ row }) => {
          const a = row.original;
          if (a.role !== 'admin') return null;
          return (
            <div className="flex justify-end gap-1.5">
              <Can code="Platform.Billing.View">
                <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" render={<Link href={`/platform/admins/${a.id}/billing`} />}>
                  <Wallet className="mr-1 h-3.5 w-3.5" /> {t('platform.admins.list.billing', 'Billing')}
                </Button>
              </Can>
              <Can code="Platform.Tenants.Impersonate">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-2 text-xs"
                  disabled={a.status !== 'active' || impersonate.isPending}
                  onClick={() => setLoginTarget(a)}
                  title={a.status !== 'active' ? t('platform.admins.list.noImpersonate', 'Disabled accounts cannot be impersonated') : undefined}
                >
                  <LogIn className="mr-1 h-3.5 w-3.5" /> {t('platform.admins.list.loginAs', 'Login as')}
                </Button>
              </Can>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" aria-label={t('platform.admins.list.moreActions', 'More actions')}>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem className="cursor-pointer gap-2 text-xs" render={<Link href={`/platform/admins/${a.id}`} />}>
                    <Eye className="h-3.5 w-3.5" /> {t('platform.admins.list.details', 'Details')}
                  </DropdownMenuItem>
                  <Can code="Platform.Admins.Edit">
                    <DropdownMenuItem className="cursor-pointer gap-2 text-xs" onClick={() => setFormTarget(a)}>
                      <Pencil className="h-3.5 w-3.5" /> {t('common.edit', 'Edit')}
                    </DropdownMenuItem>
                  </Can>
                  <Can code="Platform.Billing.Manage">
                    <DropdownMenuItem
                      className="cursor-pointer gap-2 text-xs"
                      onClick={() =>
                        setSubTarget({ id: a.id, name: a.name, packageId: a.packageId, willExpire: a.willExpire, trialEndsAt: a.trialEndsAt })
                      }
                    >
                      <CalendarClock className="h-3.5 w-3.5" /> {t('platform.admins.sub.title', 'Update subscription')}
                    </DropdownMenuItem>
                  </Can>
                  <Can code="Platform.Admins.Edit">
                    <DropdownMenuItem className="cursor-pointer gap-2 text-xs" onClick={() => setStatusTarget(a)}>
                      <Power className="h-3.5 w-3.5" />{' '}
                      {a.status === 'active' ? t('platform.admins.list.disable', 'Disable account') : t('platform.admins.list.enable', 'Enable account')}
                    </DropdownMenuItem>
                  </Can>
                  <Can code="Platform.Tenants.View">
                    <DropdownMenuItem
                      className="cursor-pointer gap-2 text-xs"
                      disabled={exportCsv.isPending}
                      onClick={() => exportCsv.mutate(a.id, { onSuccess: () => toast.success(t('platform.admins.export.done', 'Export downloaded')) })}
                    >
                      <Download className="h-3.5 w-3.5" /> {t('platform.admins.export.button', 'Export active customers')}
                    </DropdownMenuItem>
                  </Can>
                  <DropdownMenuSeparator />
                  <Can code="Platform.Admins.Delete">
                    <DropdownMenuItem className="cursor-pointer gap-2 text-xs text-destructive" onClick={() => setDeleteTarget(a)}>
                      <Trash2 className="h-3.5 w-3.5" /> {t('common.delete', 'Delete')}
                    </DropdownMenuItem>
                  </Can>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [impersonate.isPending, exportCsv, t],
  );

  if (isLoading) return <PageSkeleton variant="table" rows={5} />;
  if (error || !data) {
    return (
      <EmptyState variant="error"
        title={t('platform.admins.list.loadFailed', 'Failed to load admins')}
        description={error instanceof Error ? error.message : t('platform.admins.list.loadFailedHint', 'Could not retrieve admin accounts.')}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const { summary } = data;

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.admins.list.title', 'Second Admins')}
        subtitle={t('platform.admins.list.subtitle', 'Tenant owner accounts and platform-level administrators')}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('common.crumb.admins', 'Admins') },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Can code="Platform.Tenants.View">
              <Button
                variant="outline"
                size="sm"
                disabled={exportCsv.isPending}
                onClick={() => exportCsv.mutate(undefined, { onSuccess: () => toast.success(t('platform.admins.export.done', 'Export downloaded')) })}
              >
                <Download className="mr-1.5 h-4 w-4" /> {t('platform.admins.export.all', 'Export active customers')}
              </Button>
            </Can>
            <Can code="Platform.Packages.View">
              <Button variant="outline" size="sm" render={<Link href="/platform/admins/packages" />}>
                {t('platform.admins.list.adminPackages', 'Admin Packages')}
              </Button>
            </Can>
            <Can code="Platform.Admins.Create">
              <Button size="sm" onClick={() => setFormTarget('new')}>
                <Plus className="mr-1.5 h-4 w-4" /> {t('platform.admins.form.newTitle', 'Add admin')}
              </Button>
            </Can>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border/60 bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t('platform.admins.list.kpiTotal', 'Total Administrators')}</p>
              <p className="text-2xl font-bold tracking-tight text-foreground font-mono mt-0.5">{summary.total}</p>
              <p className="text-xs text-muted-foreground">{t('platform.admins.list.kpiSuper', '{n} super admin', { n: summary.superAdmins })}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t('platform.admins.list.kpiActive', 'Active Accounts')}</p>
              <p className="text-2xl font-bold tracking-tight text-emerald-500 font-mono mt-0.5">{summary.active}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">{t('platform.admins.list.kpiLinked', 'Linked to a Portal')}</p>
              <p className="text-2xl font-bold tracking-tight text-blue-500 font-mono mt-0.5">{summary.linked}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <DataTable urlState
        columns={columns}
        data={data.items}
        getRowId={(row) => row.id}
        searchPlaceholder={t('platform.admins.list.searchPlaceholder', 'Search name, email, phone...')}
        server={{
          page,
          pageSize,
          total: data.total,
          onPageChange: setPage,
          onPageSizeChange: (size) => {
            setPageSize(size);
            setPage(1);
          },
          search,
          onSearchChange: (q) => {
            setSearch(q);
            setPage(1);
          },
        }}
        toolbarActions={
          <div className="flex gap-2">
            <select
              aria-label={t('platform.admins.list.filterRole', 'Filter by role')}
              className={selectClass}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t('platform.admins.list.allRoles', 'All roles')}</option>
              <option value="admin">{t('platform.admins.list.tenantAdmins', 'Tenant admins')}</option>
              <option value="super_admin">{t('platform.admins.list.superAdmins', 'Super admins')}</option>
            </select>
            <select
              aria-label={t('platform.admins.list.filterStatus', 'Filter by status')}
              className={selectClass}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t('platform.admins.list.allAccounts', 'All accounts')}</option>
              <option value="active">{t('status.active', 'Active')}</option>
              <option value="inactive">{t('status.inactive', 'Inactive')}</option>
            </select>
          </div>
        }
        emptyTitle={t('platform.admins.list.emptyTitle', 'No admins found')}
        emptyDescription={t('platform.admins.list.emptyHint', 'No admin accounts match your filters.')}
      />

      <ConfirmDialog
        open={Boolean(loginTarget)}
        onOpenChange={(open) => !open && setLoginTarget(null)}
        title={loginTarget ? t('platform.admins.list.loginTitle', 'Login as {name}?', { name: loginTarget.name }) : t('platform.admins.list.loginAsAdmin', 'Login as admin')}
        description={t('platform.admins.list.loginDesc', "You will act inside this tenant's admin portal with a short-lived session (no refresh). Password, profile and payment-gateway changes are blocked, and the action is audit-logged. Your super-admin session ends — sign in again afterwards to return.")}
        confirmLabel={impersonate.isPending ? t('platform.admins.list.signingIn', 'Signing in…') : t('platform.admins.list.loginAsAdmin', 'Login as admin')}
        onConfirm={() => loginTarget && impersonate.mutate(loginTarget)}
      />

      <AdminFormDialog
        open={formTarget !== null}
        onOpenChange={(open) => !open && setFormTarget(null)}
        admin={formTarget === 'new' ? null : formTarget}
      />
      <AdminSubscriptionDialog target={subTarget} onClose={() => setSubTarget(null)} />
      <ConfirmDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={
          statusTarget?.status === 'active'
            ? t('platform.admins.list.disableTitle', 'Disable {name}?', { name: statusTarget?.name ?? '' })
            : t('platform.admins.list.enableTitle', 'Enable {name}?', { name: statusTarget?.name ?? '' })
        }
        description={
          statusTarget?.status === 'active'
            ? t('platform.admins.list.disableDesc', 'The admin can no longer sign in until the account is enabled again.')
            : t('platform.admins.list.enableDesc', 'The admin can sign in again.')
        }
        confirmLabel={statusTarget?.status === 'active' ? t('platform.admins.list.disable', 'Disable account') : t('platform.admins.list.enable', 'Enable account')}
        onConfirm={() => {
          if (!statusTarget) return;
          const next = statusTarget.status === 'active' ? 'inactive' : 'active';
          setAdminStatus.mutate(
            { id: statusTarget.id, status: next },
            { onSuccess: () => toast.success(t('platform.admins.list.statusSaved', 'Account status updated')) },
          );
          setStatusTarget(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('platform.admins.list.deleteTitle', 'Delete {name}?', { name: deleteTarget?.name ?? '' })}
        description={t('platform.admins.list.deleteDesc', 'The admin login is removed and its sessions are revoked. Customers and portal data stay.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteAdmin.mutate(deleteTarget.id, { onSuccess: () => toast.success(t('platform.admins.list.deleted', 'Admin deleted')) });
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
