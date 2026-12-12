'use client';

import Link from 'next/link';
import { Edit, Eye, MoreHorizontal, Phone, AlertCircle, Copy, Receipt, MessageSquare, Server, Trash2, Link2 } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';

import type { usePrefetchCustomer } from '../../hooks/use-customers';
import type { Customer } from '../../types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Can } from '@/components/shared/Can';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { useTranslations } from '@/i18n/locale-context';
import { customerStatusLabel } from '../../lib/labels';
import { ymd, type BulkModal } from './list-helpers';

interface CustomerColumnDeps {
  t: ReturnType<typeof useTranslations>;
  handleCopy: (text: string, label: string) => void;
  prefetchCustomer: ReturnType<typeof usePrefetchCustomer>;
  setSmsTargets: Dispatch<SetStateAction<string[]>>;
  setBulkModal: Dispatch<SetStateAction<BulkModal>>;
  setDeleteId: Dispatch<SetStateAction<string | null>>;
}

/** Column definitions of the customer directory table (memoised by the page). */
export function buildCustomerColumns({
  t,
  handleCopy,
  prefetchCustomer,
  setSmsTargets,
  setBulkModal,
  setDeleteId,
}: CustomerColumnDeps): LegacyColumnDef<Customer, unknown>[] {
  return [
    {
      id: 'id',
      header: t('admin.customers.list.colId', 'C.ID'),
      size: 75,
      minSize: 55,
      cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.id}</span>,
      meta: { mobile: 'hide' },
    },
    {
      id: 'customer',
      header: t('admin.customers.list.colSubscriber', 'Subscriber'),
      size: 240,
      minSize: 160,
      enableHiding: false,
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-xs font-bold text-primary">
                {c.name.slice(0, 2).toUpperCase()}
              </div>
              <span
                className={cn(
                  'absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full ring-2 ring-background',
                  c.online ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                )}
              />
            </div>
            <div className="min-w-0 flex-1">
              <Link
                href={`/admin/customers/${c.id}`}
                onMouseEnter={() => void prefetchCustomer(c.id)}
                onFocus={() => void prefetchCustomer(c.id)}
                className="block w-full truncate py-0.5 text-left text-sm font-bold text-foreground transition-colors hover:text-primary hover:underline"
              >
                {c.name}
              </Link>
              <div className="truncate font-mono text-xs text-muted-foreground">{c.username || '—'}</div>
            </div>
          </div>
        );
      },
      meta: { mobile: 'title' },
    },
    {
      id: 'package',
      header: t('admin.customers.list.colPackage', 'Package'),
      size: 180,
      minSize: 120,
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="truncate font-semibold text-foreground">{row.original.packageName || '—'}</div>
          {row.original.packagePrice !== null && (
            <div className="font-mono text-xs text-muted-foreground">
              <CurrencyDisplay amount={row.original.packagePrice} />
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'area',
      header: t('admin.customers.list.colArea', 'Area / Sub-area'),
      size: 180,
      minSize: 120,
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-foreground">{row.original.areaName || '—'}</div>
          {row.original.subAreaName && <div className="truncate text-xs text-muted-foreground">{row.original.subAreaName}</div>}
        </div>
      ),
    },
    {
      id: 'mobile',
      header: t('admin.customers.list.colMobile', 'Mobile'),
      size: 150,
      minSize: 110,
      cell: ({ row }) => (
        <div className="flex items-center gap-1 font-mono text-xs text-foreground">
          <Phone className="h-3 w-3 text-muted-foreground shrink-0" />
          {row.original.phone ? <a href={`tel:${row.original.phone}`} className="hover:underline truncate">{row.original.phone}</a> : <span>—</span>}
        </div>
      ),
    },
    {
      id: 'address',
      header: t('admin.customers.list.colAddress', 'Address'),
      size: 220,
      minSize: 120,
      cell: ({ row }) => <span className="block truncate text-xs text-muted-foreground">{row.original.address || '—'}</span>,
      meta: { mobile: 'hide' },
    },
    {
      id: 'router',
      header: t('admin.customers.list.colRouter', 'Router'),
      size: 160,
      minSize: 110,
      cell: ({ row }) => (
        <div className="flex items-center gap-1 min-w-0 font-mono text-xs text-foreground">
          <Server className="h-3 w-3 shrink-0 text-primary/70" />
          <span className="truncate">{row.original.routerName || '—'}</span>
        </div>
      ),
    },
    {
      id: 'pppoeSecret',
      header: t('admin.customers.list.colPppoe', 'PPPoE Secret'),
      size: 170,
      minSize: 120,
      cell: ({ row }) =>
        row.original.username ? (
          <div className="flex items-center justify-between gap-1 rounded border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-xs text-foreground min-w-0">
            <span className="truncate">{row.original.username}</span>
            <button
              type="button"
              onClick={() => handleCopy(row.original.username, t('admin.customers.list.pppoeSecret', 'PPPoE Secret'))}
              aria-label={t('admin.customers.list.copyPppoe', 'Copy PPPoE secret')}
              className="shrink-0 text-muted-foreground transition-colors hover:text-primary"
            >
              <Copy className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
      meta: { mobile: 'hide' },
    },
    {
      id: 'payment',
      header: t('admin.customers.list.colExpiry', 'Expiry Date'),
      size: 155,
      minSize: 115,
      cell: ({ row }) => {
        const isExpired = row.original.status === 'expired';
        return (
          <div className="min-w-0">
            <div className={cn('font-mono text-xs font-semibold whitespace-nowrap', isExpired ? 'flex items-center gap-1 text-destructive' : 'text-foreground')}>
              {isExpired && <AlertCircle className="h-3 w-3 shrink-0 text-destructive" />}
              <span>{ymd(row.original.expiryDate)}</span>
            </div>
            {row.original.paymentSummary && <div className="text-xs text-muted-foreground truncate">{row.original.paymentSummary}</div>}
          </div>
        );
      },
      meta: { mobileLabel: t('admin.customers.list.expires', 'Expires') },
    },
    {
      id: 'connStatus',
      header: t('admin.customers.list.colConn', 'Conn Status'),
      size: 120,
      minSize: 90,
      cell: ({ row }) => (
        <StatusBadge status={row.original.online ? 'online' : 'offline'} label={customerStatusLabel(t, row.original.online ? 'online' : 'offline')} />
      ),
      meta: { mobile: 'status' },
    },
    {
      id: 'accStatus',
      header: t('admin.customers.list.colAcc', 'Acc Status'),
      size: 120,
      minSize: 90,
      cell: ({ row }) => (
        <StatusBadge status={row.original.status} label={customerStatusLabel(t, row.original.status)} />
      ),
      meta: { mobile: 'status' },
    },
    {
      id: 'balance',
      header: t('admin.customers.list.colBalance', 'Balance'),
      size: 110,
      minSize: 85,
      cell: ({ row }) => (
        <span className={cn('font-mono text-xs font-bold', row.original.balanceBdt > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
          <CurrencyDisplay amount={row.original.balanceBdt} />
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('admin.customers.list.colActions', 'Actions')}</span>,
      size: 55,
      minSize: 55,
      maxSize: 55,
      enableResizing: false,
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" aria-label={t('admin.customers.list.actionsFor', 'Actions for {name}', { name: c.name })} className="h-9 w-9 rounded-md hover:bg-muted/80">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52 p-1">
                <div className="px-2 py-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">{t('admin.customers.list.subscriberActions', 'Subscriber Actions')}</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer gap-2 text-xs" render={<Link href={`/admin/customers/${c.id}`} />}>
                  <Eye className="h-3.5 w-3.5 text-primary" /> {t('admin.customers.list.viewDetails', 'View Details')}
                </DropdownMenuItem>
                <Can menu="customer" action="update">
                  <DropdownMenuItem className="cursor-pointer gap-2 text-xs" render={<Link href={`/admin/customers/${c.id}/edit`} />}>
                    <Edit className="h-3.5 w-3.5" /> {t('admin.customers.list.editProfile', 'Edit Profile')}
                  </DropdownMenuItem>
                </Can>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer gap-2 text-xs" render={<Link href={`/admin/customer-payments/new?customerId=${c.id}`} />}>
                  <Receipt className="h-3.5 w-3.5 text-emerald-500" /> {t('admin.customers.list.collectPayment', 'Collect Payment')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs"
                  onClick={() => {
                    const url = `${window.location.origin}/pay?customer=${encodeURIComponent(c.id)}`;
                    handleCopy(url, t('admin.customers.list.subscriptionLink', 'Subscription Link'));
                  }}
                >
                  <Link2 className="h-3.5 w-3.5 text-sky-500" /> {t('admin.customers.list.copySubLink', 'Copy Subscription Link')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-xs"
                  onClick={() => {
                    setSmsTargets([c.id]);
                    setBulkModal('sms');
                  }}
                >
                  <MessageSquare className="h-3.5 w-3.5 text-amber-500" /> {t('admin.customers.list.sendSms', 'Send SMS')}
                </DropdownMenuItem>
                <Can menu="customer" action="delete">
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" className="cursor-pointer gap-2 text-xs" onClick={() => setDeleteId(c.id)}>
                    <Trash2 className="h-3.5 w-3.5" /> {t('admin.customers.list.deleteAccount', 'Delete Account')}
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
      meta: { mobile: 'actions' },
    },
  ];
}
