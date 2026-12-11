'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { WatchNav } from '../components/WatchNav';
import {
  useExportAudits,
  useExportSessionLog,
  useRetention,
  useSaveRetention,
  useSessionLog,
  type SessionFilters,
} from '../hooks/useNetworkWatch';
import type { ExportAudit, SessionLogRow } from '../types';
import { Can } from '@/lib/permissions';

const EMPTY: SessionFilters = { phone: '', mac: '', ip: '', from: '', to: '' };
const PAGE_SIZE = 50;

export function SessionLogPage() {
  const { t } = useLocale();
  const [draft, setDraft] = useState<SessionFilters>(EMPTY);
  const [filters, setFilters] = useState<SessionFilters>(EMPTY);
  const [page, setPage] = useState(1);
  const log = useSessionLog(filters, page);
  const exportCsv = useExportSessionLog();
  const audits = useExportAudits();
  const retention = useRetention();
  const saveRetention = useSaveRetention();
  const [days, setDays] = useState('365');

  useEffect(() => {
    if (retention.data) setDays(String(retention.data.logRetentionDays));
  }, [retention.data]);

  const kindLabel = (k: SessionLogRow['subjectKind']) =>
    k === 'guest'
      ? t('admin.networkWatch.log.guest', 'Guest')
      : k === 'customer'
        ? t('admin.networkWatch.log.customer', 'Customer')
        : t('admin.networkWatch.log.unknown', 'Unknown');

  const columns = useMemo<LegacyColumnDef<SessionLogRow, unknown>[]>(
    () => [
      {
        accessorKey: 'phone',
        header: t('admin.networkWatch.log.colWho', 'Who'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-mono">{row.original.phone ?? row.original.username}</p>
            <p className="text-muted-foreground">
              {kindLabel(row.original.subjectKind)}
              {row.original.subscriberName ? ` · ${row.original.subscriberName}` : ''}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'mac',
        header: t('admin.networkWatch.log.colMac', 'MAC'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.mac ?? '—'}</span>,
      },
      {
        accessorKey: 'ipAddress',
        header: t('admin.networkWatch.log.colIp', 'IP'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.ipAddress ?? '—'}</span>,
      },
      {
        accessorKey: 'nasIp',
        header: t('admin.networkWatch.log.colNas', 'NAS / spot'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.spotName ?? row.original.nasName ?? '—'}</p>
            <p className="text-muted-foreground font-mono">{row.original.nasIp ?? ''}</p>
          </div>
        ),
      },
      {
        accessorKey: 'startedAt',
        header: t('admin.networkWatch.log.colStart', 'Start'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.startedAt)}</span>,
      },
      {
        accessorKey: 'stoppedAt',
        header: t('admin.networkWatch.log.colStop', 'Stop'),
        cell: ({ row }) =>
          row.original.stoppedAt ? (
            <span className="text-xs">{when(row.original.stoppedAt)}</span>
          ) : (
            <Badge variant="outline" tone="success">
              {t('admin.networkWatch.log.live', 'Online')}
            </Badge>
          ),
      },
      {
        accessorKey: 'bytesOut',
        header: t('admin.networkWatch.log.colBytes', 'Down / up'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {formatBytes(row.original.bytesOut)} / {formatBytes(row.original.bytesIn)}
          </span>
        ),
      },
    ],
    // kindLabel only depends on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const auditColumns = useMemo<LegacyColumnDef<ExportAudit, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.networkWatch.log.auditWhen', 'When'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'userName',
        header: t('admin.networkWatch.log.auditWho', 'Exported by'),
        cell: ({ row }) => <span className="text-xs">{row.original.userName ?? `#${row.original.userId}`}</span>,
      },
      {
        accessorKey: 'filters',
        header: t('admin.networkWatch.log.auditFilters', 'Filters'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.filters}</span>,
      },
      {
        accessorKey: 'rowCount',
        header: t('admin.networkWatch.log.auditRows', 'Rows'),
        cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.rowCount}</span>,
      },
    ],
    [t],
  );

  const search = (e: FormEvent) => {
    e.preventDefault();
    setFilters(draft);
    setPage(1);
  };

  const field = (k: keyof SessionFilters, label: string, type = 'text', placeholder?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`nwl-${k}`}>{label}</Label>
      <Input
        id={`nwl-${k}`}
        type={type}
        className={type === 'datetime-local' ? 'w-52' : 'w-44 font-mono'}
        placeholder={placeholder}
        value={draft[k]}
        onChange={(e) => setDraft((p) => ({ ...p, [k]: e.target.value }))}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.log.title', 'Connection log')}
        subtitle={t(
          'admin.networkWatch.log.subtitle',
          'Who was online, with which device and IP, on which NAS or spot, from when to when (BTRC record). Kept for {days} days.',
          { days: String(log.data?.retentionDays ?? retention.data?.logRetentionDays ?? 365) },
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch', url: '/admin/network-watch' },
          { label: 'Connection log' },
        ]}
        actions={
          <Can code="NetworkWatch.Edit">
            <Button
              variant="outline"
              disabled={exportCsv.isPending}
              onClick={() =>
                exportCsv.mutate(filters, {
                  onSuccess: () => toast.success(t('admin.networkWatch.log.exported', 'Export downloaded and recorded')),
                })
              }
            >
              <Download className="mr-1.5 h-4 w-4" />
              {t('admin.networkWatch.log.export', 'Export CSV')}
            </Button>
          </Can>
        }
      />
      <WatchNav />
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        {field('phone', t('admin.networkWatch.log.phone', 'Phone'), 'text', '01712345678')}
        {field('mac', t('admin.networkWatch.log.colMac', 'MAC'), 'text', 'AA:BB:CC:DD:EE:FF')}
        {field('ip', t('admin.networkWatch.log.colIp', 'IP'), 'text', '100.64.0.10')}
        {field('from', t('admin.networkWatch.log.from', 'From'), 'datetime-local')}
        {field('to', t('admin.networkWatch.log.to', 'To'), 'datetime-local')}
        <Button type="submit">
          <Search className="mr-1.5 h-4 w-4" />
          {t('admin.networkWatch.log.search', 'Search')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setDraft(EMPTY);
            setFilters(EMPTY);
            setPage(1);
          }}
        >
          {t('admin.networkWatch.log.clear', 'Clear')}
        </Button>
      </form>
      {log.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkWatch.loadFailed', 'Could not load network watch')}
          description={log.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => log.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={log.data?.items ?? []}
          isLoading={log.isLoading}
          getRowId={(r) => String(r.id)}
          pageSizeOptions={[PAGE_SIZE]}
          server={{
            page,
            pageSize: PAGE_SIZE,
            total: log.data?.total ?? 0,
            onPageChange: setPage,
            onPageSizeChange: () => setPage(1),
          }}
          emptyTitle={t('admin.networkWatch.log.empty', 'No sessions')}
          emptyDescription={t('admin.networkWatch.log.emptyDesc', 'Nothing matches these filters.')}
        />
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">{t('admin.networkWatch.log.audit', 'Export history')}</h2>
          <DataTable
            columns={auditColumns}
            data={audits.data ?? []}
            isLoading={audits.isLoading}
            getRowId={(r) => String(r.id)}
            emptyTitle={t('admin.networkWatch.log.auditEmpty', 'No exports yet')}
          />
        </section>
        <section className="border-border/70 bg-card h-fit space-y-3 rounded-xl border p-5 shadow-sm">
          <h2 className="text-sm font-semibold">{t('admin.networkWatch.log.retention', 'Keep the log for')}</h2>
          <div className="flex items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="nwl-days">{t('admin.networkWatch.log.days', 'Days')}</Label>
              <Input
                id="nwl-days"
                type="number"
                min={90}
                max={3650}
                className="w-28"
                value={days}
                onChange={(e) => setDays(e.target.value)}
              />
            </div>
            <Can code="NetworkWatch.Edit">
              <Button
                disabled={saveRetention.isPending || days.trim() === ''}
                onClick={() =>
                  saveRetention.mutate(Number(days), {
                    onSuccess: () => toast.success(t('admin.networkWatch.log.retentionSaved', 'Retention saved')),
                  })
                }
              >
                {t('common.save', 'Save')}
              </Button>
            </Can>
          </div>
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.networkWatch.log.retentionHint',
              'BTRC expects at least one year (365 days). Older rows are deleted every hour.',
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
