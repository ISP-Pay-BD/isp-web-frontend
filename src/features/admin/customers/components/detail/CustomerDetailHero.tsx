'use client';

import Link from 'next/link';
import { PageHero } from '@/components/motion/PageHero';
import {
  Edit,
  Zap,
  Phone,
  MapPin,
  WifiOff,
  Activity,
  User,
  Shield,
  FileText,
  RefreshCw,
  MoreVertical,
  ChevronRight,
  Key,
  BadgeCheck,
  CalendarRange,
} from 'lucide-react';
import type { CustomerDetail } from '../../types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Can } from '@/components/shared/Can';
import { useIsPopScoped } from '@/lib/permissions/can';
import { useAccessStore } from '@/stores/access-store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslations } from '@/i18n/locale-context';
import { customerStatusLabel } from '../../lib/labels';
import { dash, type CustomerActions } from './detail-format';

/** Breadcrumb navigation above the customer hero. */
export function CustomerDetailBreadcrumb({ customer }: { customer: CustomerDetail }) {
  const t = useTranslations();
  return (
    <div className="text-muted-foreground flex items-center gap-2 text-xs">
      <Link href="/admin/dashboard" className="hover:text-foreground transition-colors">
        {t('admin.customers.detail.breadcrumbDashboard', 'Dashboard')}
      </Link>
      <ChevronRight className="text-muted-foreground/60 h-3 w-3" />
      <Link href="/admin/customers" className="hover:text-foreground transition-colors">
        {t('admin.customers.detail.breadcrumbCustomers', 'Customers')}
      </Link>
      <ChevronRight className="text-muted-foreground/60 h-3 w-3" />
      <span className="text-foreground font-medium">{customer.name}</span>
      <Badge variant="outline" className="border-border/60 ml-1 font-mono text-xs">
        #{customer.id}
      </Badge>
    </div>
  );
}

interface CustomerDetailHeroProps {
  customer: CustomerDetail;
  pppoe: CustomerDetail['pppoe'] | undefined;
  actions: CustomerActions;
}

/** Main profile hero banner: identity, status badges and the quick actions ribbon. */
export function CustomerDetailHero({ customer, pppoe, actions }: CustomerDetailHeroProps) {
  const t = useTranslations();
  const popScoped = useIsPopScoped();
  // The backend refuses KYC to employee logins.
  const employee = useAccessStore((s) => s.portal === 'employee');
  return (
    <PageHero>
      <div className="border-border/70 from-card/95 via-card/70 to-card/40 relative overflow-hidden rounded-2xl border bg-gradient-to-br p-6 shadow-lg backdrop-blur-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Identity & Status */}
          <div className="flex items-start gap-4 sm:items-center">
            <div className="relative shrink-0">
              <div className="from-primary/25 to-primary/5 border-primary/30 text-primary flex h-16 w-16 items-center justify-center rounded-2xl border bg-gradient-to-br text-2xl font-bold shadow-inner">
                {customer.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <span
                className={`border-background absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  customer.online ? 'bg-emerald-500' : 'bg-slate-500'
                }`}
                title={
                  customer.online
                    ? t('admin.customers.detail.subscriberOnline', 'Subscriber is Online')
                    : t('admin.customers.detail.subscriberOffline', 'Subscriber is Offline')
                }
              >
                {customer.online && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-foreground text-2xl font-bold tracking-tight">
                  {customer.name}
                </h1>
                <StatusBadge
                  status={customer.status}
                  label={customerStatusLabel(t, customer.status)}
                />
                {customer.online ? (
                  <Badge variant="outline" tone="success" className="gap-1.5 text-xs font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {t('admin.customers.status.online', 'Online')}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="bg-muted/40 text-muted-foreground border-border/60 gap-1.5 text-xs"
                  >
                    <WifiOff className="h-3 w-3" />
                    {t('admin.customers.status.offline', 'Offline')}
                  </Badge>
                )}
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/10 text-primary font-mono text-xs uppercase"
                >
                  {customer.connectionType}
                </Badge>
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center gap-3 pt-0.5 font-mono text-xs">
                <span className="text-foreground flex items-center gap-1.5 font-medium">
                  <User className="text-primary h-3.5 w-3.5" />{' '}
                  {dash(pppoe?.name || customer.username)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Phone className="text-muted-foreground h-3.5 w-3.5" /> {dash(customer.phone)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="text-muted-foreground h-3.5 w-3.5" />{' '}
                  {dash(customer.areaName)}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions Ribbon */}
          <div className="flex flex-wrap items-center gap-2">
            <Can code="Payments.Collect">
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/25 gap-1.5 text-xs font-semibold shadow-md"
                render={<Link href={`/admin/customer-payments/new?customerId=${customer.id}`} />}
              >
                <Zap className="h-3.5 w-3.5" />{' '}
                {t('admin.customers.detail.rechargeLine', 'Recharge Line')}
              </Button>
            </Can>

            <Button
              size="sm"
              variant="outline"
              disabled={actions.ping.isPending}
              onClick={() => actions.ping.mutate(customer.id)}
              className="border-border/70 hover:border-primary/50 text-foreground gap-1.5 text-xs"
            >
              <Activity
                className={`text-primary h-3.5 w-3.5 ${actions.ping.isPending ? 'animate-spin' : ''}`}
              />
              {actions.ping.isPending
                ? t('admin.customers.detail.pinging', 'Pinging...')
                : t('admin.customers.detail.checkPing', 'Check Ping')}
            </Button>

            <Can code="Customers.Edit">
              <Button
                size="sm"
                variant="outline"
                className="border-border/70 text-foreground gap-1.5 text-xs"
                render={<Link href={`/admin/customers/${customer.id}/edit`} />}
              >
                <Edit className="h-3.5 w-3.5" />{' '}
                {t('admin.customers.detail.editProfile', 'Edit Profile')}
              </Button>
            </Can>

            <Can code="Customers.ChangePackage">
              <Button
                size="sm"
                variant="outline"
                className="border-border/70 text-foreground gap-1.5 text-xs"
                render={<Link href={`/admin/customers/${customer.id}/subscription`} />}
              >
                <CalendarRange className="h-3.5 w-3.5" />{' '}
                {t('admin.customerBilling.openSubscription', 'Subscription & billing')}
              </Button>
            </Can>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-border/70 text-foreground gap-1.5 text-xs"
                  >
                    <MoreVertical className="h-3.5 w-3.5" />{' '}
                    {t('admin.customers.detail.actions', 'Actions')}
                  </Button>
                }
              />
              <DropdownMenuContent
                align="end"
                className="bg-card/95 border-border/80 w-56 border backdrop-blur-xl"
              >
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs"
                  render={<Link href={`/admin/customers/${customer.id}/mac-bind`} />}
                >
                  <Shield className="text-primary h-3.5 w-3.5" />{' '}
                  {t('admin.customers.detail.macBinding', 'MAC Binding')}
                </DropdownMenuItem>
                {!employee && (
                  <DropdownMenuItem
                    className="cursor-pointer gap-2 text-xs"
                    render={<Link href={`/admin/customers/${customer.id}/kyc`} />}
                  >
                    <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />{' '}
                    {t('admin.customers.detail.kycDocs', 'KYC Documents')}
                  </DropdownMenuItem>
                )}
                <Can code="Customers.Edit">
                  <DropdownMenuItem
                    className="cursor-pointer gap-2 text-xs"
                    disabled={actions.kick.isPending}
                    onClick={() => actions.kick.mutate(customer.id)}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-amber-400" />{' '}
                    {t('admin.customers.detail.kickSession', 'Kick Session')}
                  </DropdownMenuItem>
                </Can>
                {!popScoped && (
                  <Can code="Customers.Edit">
                    <DropdownMenuItem
                      className="cursor-pointer gap-2 text-xs"
                      disabled={actions.syncPppoe.isPending}
                      onClick={() => actions.syncPppoe.mutate(customer.id)}
                    >
                      <Key className="h-3.5 w-3.5 text-amber-500" />{' '}
                      {t('admin.customers.detail.syncPppoeId', 'Sync PPPoE ID')}
                    </DropdownMenuItem>
                  </Can>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs"
                  render={<Link href={`/admin/customers/${customer.id}/audit`} />}
                >
                  <FileText className="h-3.5 w-3.5" />{' '}
                  {t('admin.customers.detail.viewAudit', 'View Audit Logs')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </PageHero>
  );
}
