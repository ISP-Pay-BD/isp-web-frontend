'use client';

import { useState, useMemo } from 'react';
import { PageContent } from '@/components/motion/PageHero';
import { useCustomer, useCustomerActions, useCustomerSession } from '../hooks/use-customers';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { CustomerDetailBreadcrumb, CustomerDetailHero } from '../components/detail/CustomerDetailHero';
import { CustomerKpiCards } from '../components/detail/CustomerKpiCards';
import { BandwidthHistoryCard, OnuDiagnosticCard, PppoeAccountCard } from '../components/detail/CustomerLineCards';
import { AccountProfileCard, FiberSpecsCard, LocationMapCard } from '../components/detail/CustomerProfileCards';
import { CustomerPaymentLedger } from '../components/detail/CustomerPaymentLedger';
import { CustomerRadiusCard } from '@/features/admin/radius/components/CustomerRadiusCard';

export function CustomerDetailPage({ id }: { id: string }) {
  const t = useTranslations();
  const { data: customer, isLoading, isError, error, refetch } = useCustomer(id);
  const sessionQuery = useCustomerSession(id);
  const actions = useCustomerActions();

  const [showPppoePassword, setShowPppoePassword] = useState(false);

  const session = sessionQuery.data;
  const pppoe = customer?.pppoe;
  const onu = customer?.onu ?? null;
  const conn = customer?.connection;
  const bandwidthUsage = useMemo(() => customer?.usage ?? [], [customer?.usage]);
  const payments = customer?.payments ?? [];

  const expiryTs = customer?.expiryDate ? Date.parse(customer.expiryDate.replace(' ', 'T')) : NaN;
  const daysLeft = Number.isFinite(expiryTs)
    ? Math.ceil((expiryTs - Date.now()) / 86_400_000)
    : null;

  const daysLeftColor =
    daysLeft === null
      ? 'text-muted-foreground bg-muted/20 border-border/60'
      : daysLeft < 0
        ? 'text-red-400 bg-red-500/10 border-red-500/20'
        : daysLeft <= 5
          ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
          : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';

  const bwToday = useMemo(() => {
    const today = bandwidthUsage[bandwidthUsage.length - 1];
    return { download: today?.downloadMb ?? 0, upload: today?.uploadMb ?? 0 };
  }, [bandwidthUsage]);

  const totalBw = useMemo(
    () =>
      bandwidthUsage.reduce(
        (acc, d) => ({ download: acc.download + d.downloadMb, upload: acc.upload + d.uploadMb }),
        { download: 0, upload: 0 },
      ),
    [bandwidthUsage],
  );

  if (isLoading) return <PageSkeleton variant="detail" rows={7} />;
  if (isError || !customer) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.customers.detail.loadFailed', 'Could not load this customer')}
        description={errorMessage(
          error,
          t(
            'admin.customers.detail.notFound',
            'The customer was not found or the server did not answer.',
          ),
        )}
        actionLabel={t('admin.customers.detail.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const live = session?.available ? session : null;
  const routerOffline = session?.routerOnline === false;
  const framedIp = live?.address || customer.ipAddress || pppoe?.address;
  const callerMac = live?.callerId || pppoe?.callerId || pppoe?.lastCallerId || customer.macAddress;
  const connected = customer.connStatus === 'conn';

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <CustomerDetailBreadcrumb customer={customer} />

      {/* Main Profile Hero Banner */}
      <CustomerDetailHero customer={customer} pppoe={pppoe} actions={actions} />

      <PageContent className="space-y-6">
        {/* Top 4 KPI Metrics */}
        <CustomerKpiCards
          customer={customer}
          live={live}
          routerOffline={routerOffline}
          sessionLoading={sessionQuery.isLoading}
          daysLeft={daysLeft}
          daysLeftColor={daysLeftColor}
          onu={onu}
          actions={actions}
        />

        {/* Unified 2-Column Dashboard Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* ================= LEFT COLUMN ================= */}
          <div className="space-y-6">
            {/* 1. MikroTik PPPoE Interface Card */}
            <PppoeAccountCard
              customer={customer}
              pppoe={pppoe}
              live={live}
              connected={connected}
              framedIp={framedIp}
              callerMac={callerMac}
              showPppoePassword={showPppoePassword}
              setShowPppoePassword={setShowPppoePassword}
              actions={actions}
            />

            {/* 2. OLT / ONU Diagnostic Card (only with a synchronized ONU) */}
            {onu && <OnuDiagnosticCard onu={onu} />}

            {/* 3. Bandwidth Usage History */}
            {bandwidthUsage.length > 0 && (
              <BandwidthHistoryCard bandwidthUsage={bandwidthUsage} bwToday={bwToday} totalBw={totalBw} />
            )}
          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="space-y-6">
            {/* 1. Account & Master Information */}
            <AccountProfileCard customer={customer} />

            {/* RADIUS (AAA) rows, sessions and speed actions — hidden while RADIUS is off */}
            <CustomerRadiusCard customerId={String(customer.id)} customerName={customer.name} />

            {/* 2. Physical Line & Fiber Specs */}
            {conn && <FiberSpecsCard conn={conn} />}

            {/* 3. Address & Geographical Map */}
            <LocationMapCard customer={customer} />
          </div>
        </div>

        {/* ================= BOTTOM FULL-WIDTH PAYMENTS LEDGER ================= */}
        <CustomerPaymentLedger customer={customer} payments={payments} />
      </PageContent>
    </div>
  );
}
