'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { platformService } from '@/lib/api/services/platform.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { formatBdt, formatCount } from '@/lib/format';
import { useTranslations } from '@/i18n/locale-context';

export function RevenueTabsSection() {
  const t = useTranslations();
  const [tab, setTab] = useState<'records' | 'packages'>('records');

  // Payment records filters
  const [search, setSearch] = useState('');
  const [adminId, setAdminId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [excludePayg, setExcludePayg] = useState(false);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('paid');
  const [paymentType, setPaymentType] = useState('all');
  const [applied, setApplied] = useState({
    search: '',
    adminId: '',
    packageId: '',
    excludePayg: false,
    month: '',
    year: '',
    status: 'paid',
    paymentType: 'all',
  });

  // Admins by package period
  const [periodMode, setPeriodMode] = useState<'all' | 'single' | 'range'>('all');
  const [fromMonth, setFromMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [fromYear, setFromYear] = useState(String(new Date().getFullYear()));
  const [toMonth, setToMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [toYear, setToYear] = useState(String(new Date().getFullYear()));
  const [pkgStatus, setPkgStatus] = useState('paid');

  const adminsQuery = useQuery({
    queryKey: ['platform', 'admins', 'brief'],
    queryFn: ({ signal }) => platformService.getAdmins({ perPage: 100 }, signal),
  });
  const packagesQuery = useQuery({
    queryKey: ['platform', 'admins', 'packages'],
    queryFn: ({ signal }) => platformService.getAdminPackages(signal),
  });

  const recordsQuery = useQuery({
    queryKey: ['platform', 'revenue', 'records', applied],
    queryFn: ({ signal }) =>
      platformService.getPlatformRevenueRecords(
        {
          search: applied.search || undefined,
          admin_id: applied.adminId || undefined,
          package_id: applied.packageId || undefined,
          exclude_payg: applied.excludePayg,
          month: applied.month || undefined,
          year: applied.year || undefined,
          status: applied.status,
          payment_type: applied.paymentType,
        },
        signal,
      ),
    enabled: tab === 'records',
  });

  const fromYm = periodMode === 'all' ? undefined : `${fromYear}-${fromMonth}`;
  const toYm = periodMode === 'all' ? undefined : periodMode === 'single' ? `${fromYear}-${fromMonth}` : `${toYear}-${toMonth}`;

  const pkgStatsQuery = useQuery({
    queryKey: ['platform', 'revenue', 'package-stats', { fromYm, toYm, pkgStatus }],
    queryFn: ({ signal }) =>
      platformService.getPlatformRevenuePackageStats({ from_ym: fromYm, to_ym: toYm, status: pkgStatus }, signal),
    enabled: tab === 'packages',
  });

  const applyThisMonth = () => {
    const now = new Date();
    const m = String(now.getMonth() + 1);
    const y = String(now.getFullYear());
    setMonth(m);
    setYear(y);
    setApplied({ search, adminId, packageId, excludePayg, month: m, year: y, status, paymentType });
  };

  const clearFilters = () => {
    setSearch('');
    setAdminId('');
    setPackageId('');
    setExcludePayg(false);
    setMonth('');
    setYear('');
    setStatus('paid');
    setPaymentType('all');
    setApplied({
      search: '',
      adminId: '',
      packageId: '',
      excludePayg: false,
      month: '',
      year: '',
      status: 'paid',
      paymentType: 'all',
    });
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
        <CardTitle className="text-base">{t('platform.revenue.tabs.title', 'Detailed Revenue Reports')}</CardTitle>
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant={tab === 'records' ? 'default' : 'outline'}
            onClick={() => setTab('records')}
          >
            {t('platform.revenue.tabs.records', 'Payment records')}
          </Button>
          <Button
            size="sm"
            variant={tab === 'packages' ? 'default' : 'outline'}
            onClick={() => setTab('packages')}
          >
            {t('platform.revenue.tabs.packages', 'Admins by package')}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {tab === 'records' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-border/60 p-3 bg-muted/20">
              <Input
                placeholder={t('platform.revenue.filter.search', 'Name, email or invoice...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 text-xs"
              />
              <select
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">{t('platform.revenue.filter.allAdmins', 'All Second Admins')}</option>
                {(adminsQuery.data?.items ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">{t('platform.revenue.filter.allPackages', 'All packages')}</option>
                {(packagesQuery.data?.items ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">{t('platform.revenue.filter.typeAll', 'All payment types')}</option>
                <option value="gateway">{t('platform.revenue.filter.typeGateway', 'Gateway')}</option>
                <option value="manual">{t('platform.revenue.filter.typeManual', 'Manual')}</option>
                <option value="wallet">{t('platform.revenue.filter.typeWallet', 'Wallet')}</option>
              </select>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">{t('platform.revenue.filter.allMonths', 'All months')}</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={String(m)}>
                    {new Date(2026, m - 1, 1).toLocaleString('en', { month: 'long' })}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                placeholder={t('platform.revenue.filter.year', 'Year (e.g. 2026)')}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="h-9 text-xs"
              />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="paid">{t('platform.revenue.filter.statusPaid', 'Successful (Paid)')}</option>
                <option value="open">{t('platform.revenue.filter.statusPending', 'Pending / Open')}</option>
                <option value="all">{t('platform.revenue.filter.statusAll', 'All statuses')}</option>
              </select>
              <label className="flex items-center gap-2 text-xs px-1">
                <input type="checkbox" checked={excludePayg} onChange={(e) => setExcludePayg(e.target.checked)} />
                {t('platform.revenue.filter.excludePayg', 'Exclude PAYG')}
              </label>
              <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2 justify-end">
                <Button size="sm" variant="outline" onClick={applyThisMonth}>
                  {t('platform.revenue.filter.thisMonth', 'This month')}
                </Button>
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  {t('common.clear', 'Clear')}
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    setApplied({ search, adminId, packageId, excludePayg, month, year, status, paymentType })
                  }
                >
                  {t('common.apply', 'Apply')}
                </Button>
              </div>
            </div>

            {recordsQuery.data ? (
              <div className="flex flex-wrap gap-6 text-sm border-b border-border/40 pb-2">
                <div>
                  <span className="text-muted-foreground">{t('platform.revenue.records.count', 'Records')}:</span>{' '}
                  <span className="font-semibold tabular-nums">{formatCount(recordsQuery.data.totalCount)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('platform.revenue.records.totalAmount', 'Filtered Total')}:</span>{' '}
                  <span className="font-semibold tabular-nums">৳{formatBdt(recordsQuery.data.totalAmountBdt)}</span>
                </div>
              </div>
            ) : null}

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/60 text-left text-muted-foreground">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.invoice', 'Invoice')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.admin', 'Admin')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.email', 'Email')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.package', 'Package')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.month', 'Month')}</th>
                    <th className="py-2 pr-3 text-right">{t('platform.revenue.col.amount', 'Amount')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.paidVia', 'Paid via')}</th>
                    <th className="py-2 pr-3">{t('platform.revenue.col.status', 'Status')}</th>
                    <th className="py-2 text-right">{t('platform.revenue.col.paidAt', 'Paid at')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {(recordsQuery.data?.items ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-muted-foreground">
                        {recordsQuery.isLoading ? t('common.loading', 'Loading...') : t('platform.revenue.records.empty', 'No matching payment records.')}
                      </td>
                    </tr>
                  ) : (
                    (recordsQuery.data?.items ?? []).map((r, i) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono text-muted-foreground">{i + 1}</td>
                        <td className="py-2 pr-3 font-mono">{r.invoice}</td>
                        <td className="py-2 pr-3 font-medium">{r.admin}</td>
                        <td className="py-2 pr-3 text-muted-foreground">{r.email || '—'}</td>
                        <td className="py-2 pr-3">{r.packageName}</td>
                        <td className="py-2 pr-3 font-mono">{r.month}</td>
                        <td className="py-2 pr-3 text-right font-mono font-semibold">৳{formatBdt(r.amountBdt)}</td>
                        <td className="py-2 pr-3 capitalize">{r.paidVia}</td>
                        <td className="py-2 pr-3">
                          <Badge variant="outline" tone={r.status === 'paid' ? 'success' : 'warning'} className="capitalize">
                            {r.status}
                          </Badge>
                        </td>
                        <td className="py-2 text-right font-mono text-muted-foreground">{r.paidAt}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border/60 p-3 bg-muted/20">
              <select
                value={periodMode}
                onChange={(e) => setPeriodMode(e.target.value as 'all' | 'single' | 'range')}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">{t('platform.revenue.period.all', 'All time')}</option>
                <option value="single">{t('platform.revenue.period.single', 'Single month')}</option>
                <option value="range">{t('platform.revenue.period.range', 'Month range')}</option>
              </select>
              {periodMode !== 'all' ? (
                <>
                  <Input type="number" min={1} max={12} value={fromMonth} onChange={(e) => setFromMonth(e.target.value.padStart(2, '0'))} className="h-9 w-20 text-xs" />
                  <Input type="number" min={2020} value={fromYear} onChange={(e) => setFromYear(e.target.value)} className="h-9 w-24 text-xs" />
                </>
              ) : null}
              {periodMode === 'range' ? (
                <>
                  <span className="text-xs text-muted-foreground">→</span>
                  <Input type="number" min={1} max={12} value={toMonth} onChange={(e) => setToMonth(e.target.value.padStart(2, '0'))} className="h-9 w-20 text-xs" />
                  <Input type="number" min={2020} value={toYear} onChange={(e) => setToYear(e.target.value)} className="h-9 w-24 text-xs" />
                </>
              ) : null}
              <select
                value={pkgStatus}
                onChange={(e) => setPkgStatus(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="paid">{t('platform.revenue.filter.statusPaid', 'Successful (Paid)')}</option>
                <option value="all">{t('platform.revenue.filter.statusAll', 'All statuses')}</option>
              </select>
            </div>

            {pkgStatsQuery.data ? (
              <div className="flex flex-wrap gap-6 text-sm border-b border-border/40 pb-2">
                <div>
                  <span className="text-muted-foreground">{t('platform.revenue.pkg.totalPayments', 'Period payments')}:</span>{' '}
                  <span className="font-semibold tabular-nums">{formatCount(pkgStatsQuery.data.totalPayments)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('platform.revenue.pkg.totalAmount', 'Period amount')}:</span>{' '}
                  <span className="font-semibold tabular-nums">৳{formatBdt(pkgStatsQuery.data.totalAmountBdt)}</span>
                </div>
              </div>
            ) : null}

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/60 text-left text-muted-foreground">
                    <th className="py-2 pr-3">{t('platform.revenue.col.package', 'Package')}</th>
                    <th className="py-2 pr-3 text-right">{t('platform.revenue.pkg.occupiedNow', 'Occupied now')}</th>
                    <th className="py-2 pr-3 text-right">{t('platform.revenue.pkg.periodPayments', 'Period payments')}</th>
                    <th className="py-2 pr-3 text-right">{t('platform.revenue.pkg.adminsPaid', 'Admins paid')}</th>
                    <th className="py-2 text-right">{t('platform.revenue.pkg.periodAmount', 'Period amount')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {(pkgStatsQuery.data?.items ?? []).map((row) => (
                    <tr key={row.packageId}>
                      <td className="py-2 pr-3 font-medium">{row.packageName}</td>
                      <td className="py-2 pr-3 text-right font-mono">{formatCount(row.occupiedNow)}</td>
                      <td className="py-2 pr-3 text-right font-mono">{formatCount(row.periodPayments)}</td>
                      <td className="py-2 pr-3 text-right font-mono">{formatCount(row.adminsPaid)}</td>
                      <td className="py-2 text-right font-mono font-semibold">৳{formatBdt(row.periodAmountBdt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
