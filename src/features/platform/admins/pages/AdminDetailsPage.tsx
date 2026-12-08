'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CalendarClock, Download, LogIn, Pencil, Router, UserCheck, UserX, Users, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/client';
import { PlatformPageHeader, platformDate, platformDateTime } from '@/features/platform/shared';
import { useAdminBilling } from '@/features/platform/shared/hooks/use-platform-catalog';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBdt, formatCount } from '@/lib/format';
import { useTranslations } from '@/i18n/locale-context';
import { useAdminDetails, useExportActiveCustomers } from '../hooks/use-admin-management';
import { AdminSubscriptionDialog, type SubscriptionTarget } from '../components/AdminSubscriptionDialog';
import { planTypeLabel, statusLabel } from '../lib/labels';
import type { AdminDetails } from '../api/admins.api';
import { AdminFormDialog } from '../components/AdminFormDialog';
import { AdminRoutersDialog } from '../components/AdminRoutersDialog';
import { LoginAsAdminDialog } from '../components/LoginAsAdminDialog';
import { useLoginAsAdmin } from '../hooks/use-login-as-admin';

/** PHP `Admin::details` (Admin.php:923) — profile, customer counts, payments, funding and subscription audit. */
export function AdminDetailsPage() {
  const t = useTranslations();
  const params = useParams<{ id: string }>();
  const id = params.id ?? '';
  const details = useAdminDetails(id);
  const notOnServer = details.error instanceof ApiError && details.error.status === 404;
  const billing = useAdminBilling(notOnServer ? id : '');
  const exportCsv = useExportActiveCustomers();
  const [subTarget, setSubTarget] = useState<SubscriptionTarget | null>(null);
  const [editing, setEditing] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [routersOpen, setRoutersOpen] = useState(false);
  const login = useLoginAsAdmin(() => setLoginOpen(false));

  if (details.isLoading || (notOnServer && billing.isLoading)) return <PageSkeleton variant="dashboard" />;

  const d = details.data;
  const b = billing.data;
  if (!d && !b) {
    return (
      <EmptyState
        variant="error"
        title={t('platform.admins.details.loadFailed', 'Failed to load admin details')}
        description={(details.error ?? billing.error) instanceof Error ? (details.error ?? billing.error)?.message : undefined}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => {
          details.refetch();
          if (notOnServer) billing.refetch();
        }}
      />
    );
  }

  const name = d?.admin.name ?? b?.name ?? '';
  const subscription: SubscriptionTarget = {
    id,
    name,
    packageId: d?.admin.packageId ?? b?.package?.id ?? null,
    lastRenewed: d?.admin.lastRenewed ?? null,
    willExpire: d?.admin.willExpire ?? b?.willExpire ?? null,
    trialEndsAt: d?.admin.trialEndsAt ?? b?.trialEndsAt ?? null,
  };

  const onExport = () =>
    exportCsv.mutate({ adminId: id, format: 'csv' }, {
      onSuccess: () => toast.success(t('platform.admins.export.done', 'Export downloaded')),
    });

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={name || t('platform.admins.details.title', 'Admin details')}
        subtitle={d ? `${d.admin.organizationName ?? d.admin.tenantSlug ?? ''} · ${d.admin.email}` : `${b?.organizationName ?? ''} · ${b?.email ?? ''}`}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('common.crumb.admins', 'Admins'), href: '/platform/admins' },
          { label: t('platform.admins.details.crumb', 'Details') },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {d ? (
              <>
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="mr-1.5 h-4 w-4" /> {t('common.edit', 'Edit')}
                </Button>
                <Button size="sm" variant="outline" disabled={d.admin.status !== 'active' || login.isPending} onClick={() => setLoginOpen(true)}>
                  <LogIn className="mr-1.5 h-4 w-4" /> {t('platform.admins.list.loginAsAdmin', 'Login as admin')}
                </Button>
              </>
            ) : null}
            <Button size="sm" variant="outline" render={<Link href={`/platform/admins/${id}/billing`} />}>
              <Wallet className="mr-1.5 h-4 w-4" /> {t('platform.admins.list.billing', 'Billing')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setSubTarget(subscription)}>
              <CalendarClock className="mr-1.5 h-4 w-4" /> {t('platform.admins.sub.title', 'Update subscription')}
            </Button>
            <Button size="sm" variant="outline" disabled={exportCsv.isPending} onClick={onExport}>
              <Download className="mr-1.5 h-4 w-4" /> {t('platform.admins.export.button', 'Export active customers')}
            </Button>
          </div>
        }
      />

      {notOnServer ? (
        <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          {t('platform.admins.details.partial', 'The full details view is not available on the server yet — showing the billing summary only.')}
        </p>
      ) : null}

      {d ? <DetailsBody d={d} onShowRouters={() => setRoutersOpen(true)} /> : null}

      {!d && b ? (
        <Card className="border-border/60">
          <CardContent className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <Info label={t('platform.admins.details.package', 'Package')} value={b.package?.name ?? t('platform.admins.list.noPackage', 'No package')} />
            <Info label={t('platform.admins.details.subscription', 'Subscription')} value={b.subscriptionStatus ? statusLabel(t, b.subscriptionStatus) : '—'} />
            <Info label={t('platform.admins.details.expires', 'Expires')} value={b.willExpire ? platformDate(b.willExpire) : '—'} />
            <Info label={t('platform.admins.details.wallet', 'Wallet')} value={b.wallet ? formatBdt(b.wallet.balanceBdt) : '—'} />
          </CardContent>
        </Card>
      ) : null}

      <AdminSubscriptionDialog target={subTarget} onClose={() => setSubTarget(null)} />
      <AdminFormDialog open={editing} onOpenChange={setEditing} admin={{ id, name }} />
      <LoginAsAdminDialog target={loginOpen ? { id, name } : null} login={login} onClose={() => setLoginOpen(false)} />
      <AdminRoutersDialog
        admin={routersOpen ? { id, name, organizationName: d?.admin.organizationName ?? name } : null}
        onClose={() => setRoutersOpen(false)}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium text-foreground">{value}</p>
    </div>
  );
}

function Kpi({ label, value, icon, tone }: { label: string; value: number; icon: ReactNode; tone: string }) {
  return (
    <Card className="border-border/60 bg-card">
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className={`mt-0.5 font-mono text-2xl font-bold tracking-tight ${tone}`}>{formatCount(value)}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">{icon}</div>
      </CardContent>
    </Card>
  );
}

function DetailsBody({ d, onShowRouters }: { d: AdminDetails; onShowRouters: () => void }) {
  const t = useTranslations();
  const a = d.admin;
  const empty = <p className="py-6 text-center text-xs text-muted-foreground">{t('platform.admins.details.none', 'Nothing recorded yet.')}</p>;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={t('platform.admins.details.customers', 'Customers')} value={d.customerStats.total} icon={<Users className="h-5 w-5" />} tone="text-foreground" />
        <Kpi label={t('platform.admins.details.active', 'Active & connected')} value={d.customerStats.active} icon={<UserCheck className="h-5 w-5" />} tone="text-emerald-500" />
        <Kpi label={t('platform.admins.details.inactive', 'Inactive / disconnected')} value={d.customerStats.inactive} icon={<UserX className="h-5 w-5" />} tone="text-red-500" />
        <Kpi label={t('platform.admins.details.routers', 'Routers')} value={d.customerStats.routers} icon={<Router className="h-5 w-5" />} tone="text-blue-500" />
      </div>
      <div className="flex justify-end">
        <Button size="sm" variant="link" onClick={onShowRouters}>
          {t('platform.admins.details.viewRouters', 'View routers')}
        </Button>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('platform.admins.details.profile', 'Profile & subscription')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info label={t('platform.admins.details.adminId', 'Admin ID')} value={a.id} />
          <Info label={t('platform.admins.details.address', 'Address')} value={a.address || '—'} />
          <Info label={t('platform.admins.details.email', 'Email')} value={a.email || '—'} />
          <Info label={t('platform.admins.details.mobile', 'Mobile')} value={a.mobile || '—'} />
          <Info
            label={t('platform.admins.details.account', 'Account')}
            value={<Badge variant={a.status === 'active' ? 'default' : 'secondary'} className="text-xs">{statusLabel(t, a.status)}</Badge>}
          />
          <Info
            label={t('platform.admins.details.portal', 'Portal')}
            value={a.tenantId ? <Link className="text-primary hover:underline" href={`/platform/tenants/${a.tenantId}`}>{a.tenantSlug ?? a.tenantId}</Link> : '—'}
          />
          <Info label={t('platform.admins.details.package', 'Package')} value={a.packageName ? `${a.packageName}${a.planType ? ` · ${planTypeLabel(t, a.planType)}` : ''}` : '—'} />
          <Info label={t('platform.admins.details.subscription', 'Subscription')} value={a.subscriptionStatus ? statusLabel(t, a.subscriptionStatus) : '—'} />
          <Info label={t('platform.admins.details.renewed', 'Last renewed')} value={a.lastRenewed ? platformDateTime(a.lastRenewed) : '—'} />
          <Info label={t('platform.admins.details.expires', 'Expires')} value={a.willExpire ? platformDateTime(a.willExpire) : '—'} />
          <Info label={t('platform.admins.details.trialEnds', 'Trial ends')} value={a.trialEndsAt ? platformDate(a.trialEndsAt) : '—'} />
          <Info label={t('platform.admins.details.lastLogin', 'Last login')} value={a.lastLoginAt ? platformDateTime(a.lastLoginAt) : '—'} />
          <Info label={t('platform.admins.details.created', 'Created')} value={a.createdAt ? platformDate(a.createdAt) : '—'} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{t('platform.admins.details.payments', 'Subscription payments')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {d.payments.length === 0
              ? empty
              : d.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border border-border/40 px-3 py-2 text-xs">
                    <span className="truncate font-mono text-muted-foreground">{p.invoice || p.id}</span>
                    <span className="font-mono">{formatBdt(p.amount)}</span>
                    <span className="text-muted-foreground">{p.method || '—'}</span>
                    <span className="text-muted-foreground">{p.month || '—'}</span>
                    <Badge variant="outline" className="text-xs">{statusLabel(t, p.status || 'pending')}</Badge>
                    <span className="text-muted-foreground">{p.createdAt ? platformDate(p.createdAt) : '—'}</span>
                  </div>
                ))}
            {d.payments.length > 0 ? (
              <p className="pt-1 text-xs font-semibold">
                {t('platform.admins.details.paymentTotal', 'Total ({count} payments): {amount}', {
                  count: d.payments.length,
                  amount: formatBdt(d.payments.reduce((sum, p) => sum + p.amount, 0)),
                })}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{t('platform.admins.details.funding', 'Funding receipts')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {d.funding.length === 0
              ? empty
              : d.funding.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-md border border-border/40 px-3 py-2 text-xs">
                    <span className="font-mono">{formatBdt(f.amount)}</span>
                    <span className="text-muted-foreground">{f.type || '—'}</span>
                    <span className="flex-1 truncate text-muted-foreground">{f.note}</span>
                    <span className="text-muted-foreground">{f.createdAt ? platformDate(f.createdAt) : '—'}</span>
                  </div>
                ))}
            {d.funding.length > 0 ? (
              <p className="pt-1 text-xs font-semibold">
                {t('platform.admins.details.fundingTotal', 'Total ({count} records): {amount}', {
                  count: d.funding.length,
                  amount: formatBdt(d.funding.reduce((sum, f) => sum + (f.type === 'debit' ? -f.amount : f.amount), 0)),
                })}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">{t('platform.admins.details.audit', 'Subscription history')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {d.auditLogs.length === 0
            ? empty
            : d.auditLogs.map((l) => (
                <div key={l.id} className="flex flex-col gap-1 rounded-md border border-border/40 px-3 py-2 text-xs sm:flex-row sm:items-center sm:gap-3">
                  <span className="w-36 shrink-0 text-muted-foreground">{l.createdAt ? platformDateTime(l.createdAt) : '—'}</span>
                  <Badge variant="secondary" className="w-fit font-mono text-xs">{l.action}</Badge>
                  <span className="flex-1 break-all font-mono text-muted-foreground">{l.meta}</span>
                  <span className="shrink-0 text-muted-foreground">{[l.actor, l.ip].filter(Boolean).join(' · ')}</span>
                </div>
              ))}
        </CardContent>
      </Card>
    </>
  );
}
