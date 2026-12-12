'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { CalendarClock, Download, Eye, Link2, LogIn, MoreVertical, Network, Pencil, Plus, ShieldCheck, Trash2, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { PlatformPageHeader, platformDateTime } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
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
import { http } from '@/lib/api/client';
import { useTranslations } from '@/i18n/locale-context';
import { planTypeLabel, statusLabel } from '../lib/labels';
import { expiryInfo, paymentState, trialDaysLeft } from '../lib/subscription-state';
import { AdminListFilters, EMPTY_ADMIN_FILTERS, type AdminFilters } from '../components/AdminListFilters';
import { AdminRoutersDialog } from '../components/AdminRoutersDialog';
import { MaintenanceBanner } from '../components/MaintenanceBanner';
import { AdminFormDialog } from '../components/AdminFormDialog';
import { LoginAsAdminDialog } from '../components/LoginAsAdminDialog';
import { useLoginAsAdmin } from '../hooks/use-login-as-admin';
import { AdminSubscriptionDialog, type SubscriptionTarget } from '../components/AdminSubscriptionDialog';
import { useDeleteAdmin, useExportActiveCustomers, useSetAdminStatus } from '../hooks/use-admin-management';

const STICKY_KEY = 'ipb_admins_sticky_action';

export function AdminsListPage() {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<AdminFilters>(EMPTY_ADMIN_FILTERS);
  const [sticky, setSticky] = useState(true);
  const [routersTarget, setRoutersTarget] = useState<PlatformAdminUser | null>(null);
  useEffect(() => {
    setSticky(window.localStorage.getItem(STICKY_KEY) !== 'false');
  }, []);
  const [loginTarget, setLoginTarget] = useState<PlatformAdminUser | null>(null);
  const [formTarget, setFormTarget] = useState<PlatformAdminUser | 'new' | null>(null);
  const [subTarget, setSubTarget] = useState<SubscriptionTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlatformAdminUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<PlatformAdminUser | null>(null);
  const setAdminStatus = useSetAdminStatus();
  const deleteAdmin = useDeleteAdmin();
  const exportCsv = useExportActiveCustomers();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'admins', 'list', { page, pageSize, search, ...filters }],
    queryFn: ({ signal }) => platformService.getAdmins({ page, perPage: pageSize, search, ...filters }, signal),
    placeholderData: keepPreviousData,
  });

  const impersonate = useLoginAsAdmin(() => setLoginTarget(null));

  const copySubscriptionLink = async (tenantId: string | null) => {
    try {
      let path = '/admin/subscription';
      if (tenantId) {
        const res = await http.get<{ url: string }>(`/v1/platform/tenants/${tenantId}/subscription-link`);
        if (res?.url) path = res.url;
      }
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      toast.success(t('platform.admins.list.linkCopied', 'Subscription link copied'));
    } catch {
      toast.error(t('platform.admins.list.copyFailed', 'Could not copy the link'));
    }
  };

  const exportCustomers = (format: 'csv' | 'xlsx', adminId?: string) =>
    exportCsv.mutate(
      { adminId, format },
      { onSuccess: () => toast.success(t('platform.admins.export.done', 'Export downloaded')) },
    );

  const deleteSelected = async (selected: PlatformAdminUser[]) => {
    let deleted = 0;
    let failed = 0;
    for (const admin of selected.filter((a) => a.role === 'admin')) {
      try {
        await deleteAdmin.mutateAsync(admin.id);
        deleted += 1;
      } catch {
        failed += 1;
      }
    }
    if (deleted) toast.success(t('platform.admins.list.bulkDeleted', '{n} admin(s) deleted', { n: deleted }));
    if (failed) toast.error(t('platform.admins.list.bulkFailed', '{n} admin(s) could not be deleted', { n: failed }));
  };

  const columns = useMemo<LegacyColumnDef<PlatformAdminUser, unknown>[]>(() => {
    const tenantOnly = (a: PlatformAdminUser, node: ReactNode) =>
      a.role === 'admin' ? node : <span className="text-muted-foreground">—</span>;
    const pill = (ok: boolean, yes: string, no: string) => (
      <Badge variant="outline" tone={ok ? 'success' : 'danger'}>
        {ok ? yes : no}
      </Badge>
    );
    const paymentLabel = {
      paid: t('platform.admins.filters.paid', 'Paid'),
      trial: t('platform.admins.filters.trial', 'Trial'),
      trial_expired: t('platform.admins.list.trialExpired', 'Trial expired'),
      expired: t('platform.admins.list.expired', 'Expired'),
      none: '—',
    };
    const iconButton = 'h-8 w-8 p-0';

    return [
      {
        id: 'serial',
        header: '#',
        size: 50,
        enableSorting: false,
        meta: { mobile: 'hide' },
        cell: ({ row }) => <span className="text-muted-foreground">{(page - 1) * pageSize + row.index + 1}</span>,
      },
      { accessorKey: 'id', header: t('platform.admins.list.colId', 'ID'), size: 80, cell: ({ row }) => <span className="font-mono">{row.original.id}</span> },
      {
        accessorKey: 'name',
        header: t('platform.admins.list.colName', 'Name'),
        size: 170,
        enableHiding: false,
        meta: { mobile: 'title' },
        cell: ({ row }) => {
          const days = trialDaysLeft(row.original);
          return (
            <div className="space-y-1">
              <div className="font-medium">{row.original.name}</div>
              {row.original.role === 'super_admin' ? (
                <Badge variant="outline">{t('platform.admins.list.roleSuper', 'Super admin')}</Badge>
              ) : null}
              {days !== null ? (
                <Badge variant="outline" tone="info">
                  {t('platform.admins.list.trialDays', 'Trial ({n}d)', { n: days })}
                </Badge>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'company',
        accessorFn: (row) => row.organizationName ?? '',
        header: t('platform.admins.list.colCompany', 'Company'),
        size: 170,
        cell: ({ row }) =>
          row.original.tenantId ? (
            <Link href={`/platform/tenants/${row.original.tenantId}`} className="hover:text-primary hover:underline">
              <div className="font-medium">{row.original.organizationName ?? '—'}</div>
              <div className="text-muted-foreground font-mono">{row.original.tenantSlug}</div>
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'totalCustomers',
        header: t('platform.admins.list.colCustomers', 'Customers'),
        size: 150,
        cell: ({ row }) =>
          tenantOnly(
            row.original,
            <div className="space-y-0.5">
              <div className="font-semibold">{row.original.totalCustomers}</div>
              <div className="text-emerald-600">{t('platform.admins.list.activeCount', '{n} active', { n: row.original.activeCustomers })}</div>
              {row.original.inactiveCustomers > 0 ? (
                <div className="text-rose-600">{t('platform.admins.list.inactiveCount', '{n} inactive', { n: row.original.inactiveCustomers })}</div>
              ) : null}
            </div>,
          ),
      },
      {
        accessorKey: 'packageName',
        header: t('platform.admins.list.colPackage', 'Package'),
        size: 140,
        cell: ({ row }) =>
          tenantOnly(
            row.original,
            <div>
              <div>{row.original.packageName ?? t('platform.admins.list.noPackage', 'No package')}</div>
              {row.original.planType ? (
                <div className="text-muted-foreground uppercase">{planTypeLabel(t, row.original.planType)}</div>
              ) : null}
            </div>,
          ),
      },
      { accessorKey: 'phone', header: t('platform.admins.list.colMobile', 'Mobile'), size: 130, cell: ({ row }) => <span className="font-mono">{row.original.phone || '—'}</span> },
      { accessorKey: 'email', header: t('platform.admins.list.colEmail', 'Email'), size: 200, cell: ({ row }) => <span className="break-all">{row.original.email}</span> },
      {
        accessorKey: 'createdAt',
        header: t('platform.admins.list.colRegistered', 'Registered'),
        size: 140,
        cell: ({ row }) => (row.original.createdAt ? platformDateTime(row.original.createdAt) : '—'),
      },
      {
        accessorKey: 'willExpire',
        header: t('platform.admins.list.colExpire', 'Expire date'),
        size: 160,
        cell: ({ row }) => {
          const info = expiryInfo(row.original);
          if (row.original.role !== 'admin' || !info) return <span className="text-muted-foreground">—</span>;
          return (
            <div>
              <div className={info.expired ? 'text-rose-600' : info.days <= 3 ? 'text-amber-600' : 'text-emerald-600'}>
                {platformDateTime(info.value)}
              </div>
              <div className="text-muted-foreground">
                {info.expired
                  ? t('platform.admins.list.expiredAgo', 'Expired ({n}d ago)', { n: info.days })
                  : t('platform.admins.list.daysLeft', '{n} day(s) left', { n: info.days })}
              </div>
            </div>
          );
        },
      },
      {
        id: 'payment',
        header: t('platform.admins.list.colPayment', 'Payment'),
        size: 120,
        cell: ({ row }) => {
          const state = paymentState(row.original);
          return tenantOnly(
            row.original,
            <Badge variant="outline" tone={state === 'paid' ? 'success' : state === 'trial' ? 'info' : 'danger'}>
              {paymentLabel[state]}
            </Badge>,
          );
        },
      },
      {
        accessorKey: 'autoDisconnect',
        header: t('platform.admins.form.autoDisconnect', 'Auto disconnect'),
        size: 130,
        cell: ({ row }) =>
          tenantOnly(row.original, pill(row.original.autoDisconnect, t('platform.admins.list.yes', 'Yes'), t('platform.admins.list.no', 'No'))),
      },
      {
        accessorKey: 'connStatus',
        header: t('platform.admins.list.colConn', 'Conn. status'),
        size: 130,
        cell: ({ row }) =>
          tenantOnly(
            row.original,
            pill(row.original.connStatus === 'conn', t('platform.admins.filters.connected', 'Connected'), t('platform.admins.filters.disconnected', 'Disconnected')),
          ),
      },
      {
        accessorKey: 'status',
        header: t('platform.admins.list.colAccount', 'Account'),
        size: 130,
        meta: { mobile: 'status' },
        cell: ({ row }) => {
          const a = row.original;
          const active = a.status === 'active';
          return (
            <div className="flex items-center gap-2">
              {a.role === 'admin' ? (
                <Switch
                  checked={active}
                  disabled={setAdminStatus.isPending}
                  aria-label={active ? t('platform.admins.list.disable', 'Disable account') : t('platform.admins.list.enable', 'Enable account')}
                  // Disabling asks first; enabling is instant, as in the old panel.
                  onCheckedChange={(on) =>
                    on
                      ? setAdminStatus.mutate(
                          { id: a.id, status: 'active' },
                          { onSuccess: () => toast.success(t('platform.admins.list.statusSaved', 'Account status updated')) },
                        )
                      : setStatusTarget(a)
                  }
                />
              ) : null}
              <span className="capitalize">{statusLabel(t, a.status)}</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'lastLoginAt',
        header: t('platform.admins.list.colLastLogin', 'Last Login'),
        size: 140,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.lastLoginAt ? platformDateTime(row.original.lastLoginAt) : t('platform.admins.list.neverLogin', 'Never recorded')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: t('platform.admins.list.colAction', 'Action'),
        size: 150,
        enableHiding: false,
        enableSorting: false,
        cell: ({ row }) => {
          const a = row.original;
          if (a.role !== 'admin') return null;
          const details = t('platform.admins.list.details', 'Details');
          const copy = t('platform.admins.list.copyLink', 'Copy subscription link');
          const subscription = t('platform.admins.sub.title', 'Update subscription');
          const loginAs = t('platform.admins.list.loginAs', 'Login as');
          const edit = t('common.edit', 'Edit');
          const routers = t('platform.admins.routers.title', 'Routers');
          return (
            <div className="flex w-[124px] flex-wrap gap-1">
              <Button size="sm" variant="outline" className={iconButton} aria-label={details} title={details} render={<Link href={`/platform/admins/${a.id}`} />}>
                <Eye className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" className={iconButton} aria-label={copy} title={copy} onClick={() => void copySubscriptionLink(a.tenantId)}>
                <Link2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className={iconButton}
                aria-label={subscription}
                title={subscription}
                onClick={() => setSubTarget({ id: a.id, name: a.name, packageId: a.packageId, willExpire: a.willExpire, trialEndsAt: a.trialEndsAt })}
              >
                <CalendarClock className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className={iconButton}
                aria-label={loginAs}
                title={a.status !== 'active' ? t('platform.admins.list.noImpersonate', 'Disabled accounts cannot be impersonated') : loginAs}
                disabled={a.status !== 'active' || impersonate.isPending}
                onClick={() => setLoginTarget(a)}
              >
                <LogIn className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" className={iconButton} aria-label={edit} title={edit} onClick={() => setFormTarget(a)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" className={iconButton} aria-label={routers} title={routers} onClick={() => setRoutersTarget(a)}>
                <Network className="h-3.5 w-3.5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button size="sm" variant="ghost" className={iconButton} aria-label={t('platform.admins.list.moreActions', 'More actions')}>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem className="cursor-pointer gap-2 text-xs" render={<Link href={`/platform/admins/${a.id}/billing`} />}>
                    <Wallet className="h-3.5 w-3.5" /> {t('platform.admins.list.billing', 'Billing')}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer gap-2 text-xs" onClick={() => exportCustomers('xlsx', a.id)}>
                    <Download className="h-3.5 w-3.5" /> {t('platform.admins.export.button', 'Export active customers')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer gap-2 text-xs text-destructive" onClick={() => setDeleteTarget(a)}>
                    <Trash2 className="h-3.5 w-3.5" /> {t('common.delete', 'Delete')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ];
    // The action handlers only close over stable setters and mutate functions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, impersonate.isPending, setAdminStatus.isPending, t]);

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
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="sm" disabled={exportCsv.isPending}>
                    <Download className="mr-1.5 h-4 w-4" /> {t('platform.admins.export.all', 'Export active customers')}
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => exportCustomers('xlsx')}>
                  {t('platform.admins.export.excel', 'Download Excel (.xlsx)')}
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => exportCustomers('csv')}>
                  {t('platform.admins.export.csv', 'Download CSV (.csv)')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" render={<Link href="/platform/admins/packages" />}>
              {t('platform.admins.list.adminPackages', 'Admin Packages')}
            </Button>
            <Button size="sm" onClick={() => setFormTarget('new')}>
              <Plus className="mr-1.5 h-4 w-4" /> {t('platform.admins.form.newTitle', 'Add admin')}
            </Button>
          </div>
        }
      />

      <MaintenanceBanner />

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdminListFilters
          value={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
        />
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            className="accent-primary h-4 w-4"
            checked={sticky}
            onChange={(e) => {
              setSticky(e.target.checked);
              window.localStorage.setItem(STICKY_KEY, String(e.target.checked));
            }}
          />
          {t('platform.admins.list.stickyAction', 'Sticky action')}
        </label>
      </div>

      <DataTable urlState
        columns={columns}
        data={data.items}
        getRowId={(row) => row.id}
        enableRowSelection
        onDeleteSelected={deleteSelected}
        stickyLastColumn={sticky}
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
        emptyTitle={t('platform.admins.list.emptyTitle', 'No admins found')}
        emptyDescription={t('platform.admins.list.emptyHint', 'No admin accounts match your filters.')}
      />

      <LoginAsAdminDialog target={loginTarget} login={impersonate} onClose={() => setLoginTarget(null)} />

      <AdminFormDialog
        open={formTarget !== null}
        onOpenChange={(open) => !open && setFormTarget(null)}
        admin={formTarget === 'new' ? null : formTarget}
      />
      <AdminSubscriptionDialog target={subTarget} onClose={() => setSubTarget(null)} />
      <AdminRoutersDialog admin={routersTarget} onClose={() => setRoutersTarget(null)} />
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
