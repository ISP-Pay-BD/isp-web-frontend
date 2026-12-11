'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Download, FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { spotTone, type SpotStatus } from '@/features/admin/guest-wifi/types';
import { ReportsNav } from '../components/ReportsNav';
import { downloadPnl, useGatewayFees, usePnl, useSaveGatewayFees } from '../hooks/useGuestReports';
import { feesError, lastDays, taka, type PnlRow, type PnlSort, type SortDir } from '../types';

const SORTS: PnlSort[] = ['gross', 'net', 'fees', 'owner', 'vouchers', 'name'];

export function GuestPnlPage() {
  const { t } = useLocale();
  const [[from, to], setRange] = useState<[string, string]>(() => lastDays(30));
  const [sort, setSort] = useState<PnlSort>('gross');
  const [dir, setDir] = useState<SortDir>('desc');
  const [exporting, setExporting] = useState<'' | 'csv' | 'xlsx'>('');
  const params = { from, to, sort, dir };
  const report = usePnl(params);

  const sortLabel = (s: PnlSort) =>
    s === 'gross'
      ? t('admin.guestReports.pnl.sortGross', 'Gross sales')
      : s === 'net'
        ? t('admin.guestReports.pnl.sortNet', 'ISP net')
        : s === 'fees'
          ? t('admin.guestReports.pnl.sortFees', 'Gateway fees')
          : s === 'owner'
            ? t('admin.guestReports.pnl.sortOwner', 'Owner share')
            : s === 'vouchers'
              ? t('admin.guestReports.pnl.sortVouchers', 'Voucher value')
              : t('admin.guestReports.pnl.sortName', 'Spot name');

  const money = (cents: number, negative = false) => (
    <span
      className={`font-mono text-sm tabular-nums ${negative && cents ? 'text-destructive' : ''}`}
    >
      {negative && cents ? '−' : ''}
      {taka(cents)}
    </span>
  );

  const columns = useMemo<LegacyColumnDef<PnlRow, unknown>[]>(
    () => [
      {
        accessorKey: 'spotName',
        header: t('admin.guestReports.pnl.colSpot', 'Spot'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-sm">
            <p className="font-medium">{row.original.spotName}</p>
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <span className="font-mono">{row.original.spotCode}</span>
              {row.original.ownerName ? `· ${row.original.ownerName}` : ''}
              {row.original.status === 'disabled' ? (
                <Badge variant="outline" tone={spotTone(row.original.status as SpotStatus)}>
                  {t('admin.guestReports.status.disabled', 'Disabled')}
                </Badge>
              ) : null}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'planCents',
        header: t('admin.guestReports.pnl.colPasses', 'Passes'),
        cell: ({ row }) => (
          <div>
            {money(row.original.planCents)}
            <p className="text-muted-foreground text-xs">×{row.original.planCount}</p>
          </div>
        ),
      },
      {
        accessorKey: 'voucherCents',
        header: t('admin.guestReports.pnl.colVouchers', 'Voucher value'),
        cell: ({ row }) => (
          <div>
            {money(row.original.voucherCents)}
            <p className="text-muted-foreground text-xs">×{row.original.voucherCount}</p>
          </div>
        ),
      },
      {
        accessorKey: 'grossCents',
        header: t('admin.guestReports.pnl.colGross', 'Gross'),
        cell: ({ row }) => money(row.original.grossCents),
      },
      {
        accessorKey: 'gatewayFeeCents',
        header: t('admin.guestReports.pnl.colFees', 'Gateway fees'),
        cell: ({ row }) => money(row.original.gatewayFeeCents, true),
      },
      {
        accessorKey: 'ownerShareCents',
        header: t('admin.guestReports.pnl.colOwner', 'Owner share'),
        cell: ({ row }) => money(row.original.ownerShareCents, true),
      },
      {
        accessorKey: 'ispNetCents',
        header: t('admin.guestReports.pnl.colNet', 'ISP net'),
        cell: ({ row }) => <span className="font-semibold">{money(row.original.ispNetCents)}</span>,
      },
    ],
    // money only depends on taka; labels only on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const exportAs = async (format: 'csv' | 'xlsx') => {
    setExporting(format);
    try {
      await downloadPnl(params, format);
    } catch (e) {
      handleApiError(e);
    } finally {
      setExporting('');
    }
  };

  const totals = report.data?.totals;
  const rows = report.data?.rows ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestReports.pnl.title', 'Spot profit and loss')}
        subtitle={t(
          'admin.guestReports.pnl.subtitle',
          'Gross sales per spot, minus gateway fees and the owner share, gives the ISP net.',
        )}
        breadcrumb={[
          { label: t('admin.guestReports.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          {
            label: t('admin.guestReports.crumb.guestWifi', 'Guest Wi-Fi'),
            url: '/admin/guest-wifi',
          },
          { label: t('admin.guestReports.nav.pnl', 'Profit and loss') },
        ]}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => exportAs('csv')}
              disabled={!!exporting || !rows.length}
            >
              <Download className="mr-1.5 h-4 w-4" />
              {t('admin.guestReports.exportCsv', 'CSV')}
            </Button>
            <Button
              variant="outline"
              onClick={() => exportAs('xlsx')}
              disabled={!!exporting || !rows.length}
            >
              <FileSpreadsheet className="mr-1.5 h-4 w-4" />
              {t('admin.guestReports.exportXlsx', 'Excel')}
            </Button>
          </div>
        }
      />
      <GuestNav />
      <ReportsNav />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="p-from">{t('admin.guestReports.from', 'From')}</Label>
          <Input
            id="p-from"
            type="date"
            className="w-40"
            value={from}
            max={to}
            onChange={(e) => setRange([e.target.value, to])}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-to">{t('admin.guestReports.to', 'To')}</Label>
          <Input
            id="p-to"
            type="date"
            className="w-40"
            value={to}
            min={from}
            onChange={(e) => setRange([from, e.target.value])}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-sort">{t('admin.guestReports.pnl.sortBy', 'Sort by')}</Label>
          <div className="flex gap-1">
            <Select
              value={sort}
              onValueChange={(x) => x && setSort(x as PnlSort)}
              items={SORTS.map((s) => ({ value: s, label: sortLabel(s) }))}
            >
              <SelectTrigger id="p-sort" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {sortLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setDir(dir === 'asc' ? 'desc' : 'asc')}
              aria-label={
                dir === 'asc'
                  ? t('admin.guestReports.pnl.asc', 'Ascending')
                  : t('admin.guestReports.pnl.desc', 'Descending')
              }
            >
              {dir === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>

      {report.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestReports.loadFailed', 'Could not load the report')}
          description={report.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => report.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            isLoading={report.isLoading}
            getRowId={(r) => String(r.spotId)}
            searchPlaceholder={t('admin.guestReports.pnl.search', 'Search spot or owner...')}
            emptyTitle={t('admin.guestReports.pnl.empty', 'No spots')}
            emptyDescription={t(
              'admin.guestReports.pnl.emptyDesc',
              'Add a guest spot to see its profit and loss.',
            )}
          />
          {totals ? (
            <Card>
              <CardContent className="grid gap-4 pt-6 sm:grid-cols-3 lg:grid-cols-6">
                <Total
                  label={t('admin.guestReports.pnl.colPasses', 'Passes')}
                  value={taka(totals.planCents)}
                />
                <Total
                  label={t('admin.guestReports.pnl.colVouchers', 'Voucher value')}
                  value={taka(totals.voucherCents)}
                />
                <Total
                  label={t('admin.guestReports.pnl.colGross', 'Gross')}
                  value={taka(totals.grossCents)}
                />
                <Total
                  label={t('admin.guestReports.pnl.colFees', 'Gateway fees')}
                  value={`−${taka(totals.gatewayFeeCents)}`}
                />
                <Total
                  label={t('admin.guestReports.pnl.colOwner', 'Owner share')}
                  value={`−${taka(totals.ownerShareCents)}`}
                />
                <Total
                  label={t('admin.guestReports.pnl.totalNet', 'Total ISP net')}
                  value={taka(totals.ispNetCents)}
                  strong
                />
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
      <FeesCard />
    </div>
  );
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={`font-mono tabular-nums ${strong ? 'text-lg font-semibold' : 'text-base'}`}>
        {value}
      </p>
    </div>
  );
}

interface FeeDraft {
  method: string;
  feePercent: string;
}

function FeesCard() {
  const { t } = useLocale();
  const fees = useGatewayFees();
  const save = useSaveGatewayFees();
  const [draft, setDraft] = useState<FeeDraft[]>([]);

  useEffect(() => {
    if (fees.data)
      setDraft(fees.data.map((f) => ({ method: f.method, feePercent: String(f.feePercent) })));
  }, [fees.data]);

  const update = (i: number, patch: Partial<FeeDraft>) =>
    setDraft((d) => d.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  const error = feesError(draft);
  const errorText =
    error === 'method'
      ? t('admin.guestReports.fees.badMethod', 'Gateway names use letters, digits and _ only.')
      : error === 'percent'
        ? t('admin.guestReports.fees.badPercent', 'Fees must be between 0 and 100%.')
        : error === 'duplicate'
          ? t('admin.guestReports.fees.duplicate', 'Each gateway can be listed once.')
          : null;

  const onSave = () =>
    save.mutate(draft, {
      onSuccess: () => toast.success(t('admin.guestReports.fees.saved', 'Gateway fees saved')),
      onError: (e) => handleApiError(e),
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('admin.guestReports.fees.title', 'Gateway fees')}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {t(
            'admin.guestReports.fees.hint',
            'Percent the payment gateway keeps from each guest payment. Vouchers have no fee.',
          )}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {draft.map((f, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor={`fee-m-${i}`}>{t('admin.guestReports.fees.method', 'Gateway')}</Label>
              <Input
                id={`fee-m-${i}`}
                className="w-40 font-mono"
                value={f.method}
                maxLength={16}
                onChange={(e) => update(i, { method: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`fee-p-${i}`}>{t('admin.guestReports.fees.percent', 'Fee %')}</Label>
              <Input
                id={`fee-p-${i}`}
                className="w-28"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.01"
                value={f.feePercent}
                onChange={(e) => update(i, { feePercent: e.target.value })}
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('admin.guestReports.fees.remove', 'Remove')}
              onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {errorText ? <p className="text-destructive text-sm">{errorText}</p> : null}
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setDraft((d) => [...d, { method: '', feePercent: '0' }])}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            {t('admin.guestReports.fees.add', 'Add gateway')}
          </Button>
          <Can code="GuestWifi.Configure">
            <Button onClick={onSave} disabled={!!error || save.isPending || fees.isLoading}>
              {t('admin.guestReports.fees.save', 'Save fees')}
            </Button>
          </Can>
        </div>
      </CardContent>
    </Card>
  );
}
