'use client';

import { Wifi, Activity, Signal, HardDrive, Clock } from 'lucide-react';
import type { CustomerDetail, CustomerOnu, CustomerSession } from '../../types';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/i18n/locale-context';
import { dash, ymd, type CustomerActions } from './detail-format';

interface CustomerKpiCardsProps {
  customer: CustomerDetail;
  live: CustomerSession | null;
  routerOffline: boolean;
  sessionLoading: boolean;
  daysLeft: number | null;
  daysLeftColor: string;
  onu: CustomerOnu | null;
  actions: CustomerActions;
}

/** Top 4 KPI metrics: live bandwidth, package, validity and the ONU optical signal. */
export function CustomerKpiCards({
  customer,
  live,
  routerOffline,
  sessionLoading,
  daysLeft,
  daysLeftColor,
  onu,
  actions,
}: CustomerKpiCardsProps) {
  const t = useTranslations();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Connection & Live Traffic */}
      <div className="border-border/70 bg-card/60 group relative overflow-hidden rounded-xl border p-4 backdrop-blur-md transition-colors hover:border-emerald-500/40">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs font-medium">
            {t('admin.customers.detail.liveBandwidth', 'Live Bandwidth')}
          </span>
          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2 text-emerald-400">
            <Activity className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <div className="text-foreground font-mono text-xl font-bold">
            {live?.rxMbps !== null && live?.rxMbps !== undefined
              ? `${live.rxMbps.toFixed(1)} Mbps`
              : '—'}
          </div>
          {live?.txMbps !== null && live?.txMbps !== undefined && (
            <span className="text-muted-foreground font-mono text-xs">
              ↓ / {live.txMbps.toFixed(1)}M ↑
            </span>
          )}
        </div>
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-400">
          <Wifi className="h-3 w-3" />
          {sessionLoading
            ? t('admin.customers.detail.checkingRouter', 'Checking router…')
            : routerOffline
              ? t('admin.customers.detail.routerOffline', 'Router offline / unreachable')
              : live
                ? live.uptime
                  ? t('admin.customers.detail.connectedUptime', 'Connected ({uptime} uptime)', {
                      uptime: live.uptime,
                    })
                  : t('admin.customers.detail.connected', 'Connected')
                : t('admin.customers.detail.noSession', 'No active session')}
        </p>
      </div>

      {/* 2. Package Tier */}
      <div className="border-border/70 bg-card/60 group hover:border-primary/40 relative overflow-hidden rounded-xl border p-4 backdrop-blur-md transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs font-medium">
            {t('admin.customers.detail.subscribedPackage', 'Subscribed Package')}
          </span>
          <div className="bg-primary/10 text-primary border-primary/20 rounded-lg border p-2">
            <HardDrive className="h-4 w-4" />
          </div>
        </div>
        <div className="text-foreground mt-2.5 truncate text-lg font-bold">
          {dash(customer.packageName)}
        </div>
        <p className="text-primary mt-1 font-mono text-xs font-semibold">
          {customer.packagePrice !== null ? (
            <CurrencyDisplay amount={customer.packagePrice} />
          ) : (
            '—'
          )}
          {customer.areaName ? ` · ${customer.areaName}` : ''}
        </p>
      </div>

      {/* 3. Validity & Expiry */}
      <div
        className={`relative overflow-hidden rounded-xl border p-4 backdrop-blur-md transition-colors ${daysLeftColor}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs font-medium">
            {t('admin.customers.detail.lineValidity', 'Line Validity')}
          </span>
          <div className="bg-card/80 border-border/60 rounded-lg border p-2">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 font-mono text-xl font-bold">
          {daysLeft === null
            ? t('admin.customers.detail.noExpiry', 'No expiry set')
            : daysLeft < 0
              ? t('admin.customers.detail.expiredAgo', 'Expired {n} days ago', {
                  n: Math.abs(daysLeft),
                })
              : t('admin.customers.detail.daysLeft', '{n} Days Left', { n: daysLeft })}
        </div>
        <p className="mt-1 font-mono text-xs opacity-90">
          {t('admin.customers.detail.dueDate', 'Due Date')}: {ymd(customer.expiryDate)}
        </p>
      </div>

      {/* 4. Optical RX Signal */}
      <div className="border-border/70 bg-card/60 group hover:border-border relative overflow-hidden rounded-xl border p-4 backdrop-blur-md transition-colors">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs font-medium">
            {t('admin.customers.detail.opticalRx', 'Optical RX Signal (ONU)')}
          </span>
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2 text-blue-400">
            <Signal className="h-4 w-4" />
          </div>
        </div>
        <div className="text-foreground mt-2.5 flex items-center gap-2 font-mono text-xl font-bold">
          <span>
            {customer.connectionType?.toLowerCase() === 'utp'
              ? t('admin.customers.detail.naUtp', 'N/A (UTP)')
              : onu?.rx && onu.rx !== 'Not found' && onu.rx !== '--'
                ? onu.rx
                : '--'}
          </span>
          {onu?.status && onu.status !== 'Not found' && onu.status !== '--' && (
            <Badge variant="outline" className="border-border/60 text-xs capitalize">
              {onu.status}
            </Badge>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-muted-foreground truncate text-xs">
            {customer.connectionType?.toLowerCase() === 'utp'
              ? t('admin.customers.detail.directUtp', 'Direct UTP Connection')
              : onu?.oltName
                ? t('admin.customers.detail.oltName', 'OLT: {name}', { name: onu.oltName })
                : t('admin.customers.detail.noOnu', 'No synchronized ONU')}
          </p>
          <button
            type="button"
            disabled={actions.refreshOnu.isPending}
            onClick={() => actions.refreshOnu.mutate(customer.id)}
            className="text-primary shrink-0 text-xs font-semibold hover:underline disabled:opacity-50"
          >
            {actions.refreshOnu.isPending
              ? t('admin.customers.detail.refreshing', 'Refreshing…')
              : t('admin.customers.detail.refresh', 'Refresh')}
          </button>
        </div>
      </div>
    </div>
  );
}
