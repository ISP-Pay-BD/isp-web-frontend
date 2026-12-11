'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { WatchNav } from '../components/WatchNav';
import { useIncidents, useResolveIncident } from '../hooks/useNetworkWatch';
import { formatDuration } from '../utils';
import type { Incident, TargetKind } from '../types';
import { Can } from '@/lib/permissions';

const ALL = 'all';
const PAGE_SIZE = 50;

function Stat({ label, value, alert }: { label: string; value: number | string; alert?: boolean }) {
  return (
    <div className="border-border/70 bg-card rounded-xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p
        className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${alert ? 'text-destructive' : ''}`}
      >
        {value}
      </p>
    </div>
  );
}

export function IncidentsPage() {
  const { t } = useLocale();
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState<Incident | null>(null);
  const incidents = useIncidents(status, kind, page);
  const resolve = useResolveIncident();

  const kindLabel = (k: TargetKind) =>
    k === 'guest_spot'
      ? t('admin.networkWatch.kind.guestSpot', 'Guest spot')
      : k === 'wireless_ap'
        ? t('admin.networkWatch.kind.wirelessAp', 'Wi-Fi AP')
        : t('admin.networkWatch.kind.router', 'Router');

  const columns = useMemo<LegacyColumnDef<Incident, unknown>[]>(
    () => [
      {
        accessorKey: 'targetName',
        header: t('admin.networkWatch.incidents.colTarget', 'Device'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-medium">{row.original.targetName}</p>
            <p className="text-muted-foreground">{kindLabel(row.original.targetKind)}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.networkWatch.incidents.colStatus', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.status === 'open' ? 'danger' : 'success'}>
            {row.original.status === 'open'
              ? t('admin.networkWatch.incidents.down', 'Down')
              : t('admin.networkWatch.incidents.recovered', 'Recovered')}
          </Badge>
        ),
      },
      {
        accessorKey: 'openedAt',
        header: t('admin.networkWatch.incidents.colOpened', 'Went down'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.openedAt)}</span>,
      },
      {
        accessorKey: 'closedAt',
        header: t('admin.networkWatch.incidents.colClosed', 'Back up'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.closedAt)}</span>,
      },
      {
        accessorKey: 'durationSeconds',
        header: t('admin.networkWatch.incidents.colDuration', 'Duration'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {formatDuration(row.original.durationSeconds)}
          </span>
        ),
      },
      {
        accessorKey: 'notifyCount',
        header: t('admin.networkWatch.incidents.colNotices', 'Alerts sent'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">
            {row.original.notifyCount}
            {row.original.flaps > 0
              ? ` · ${t('admin.networkWatch.incidents.flaps', '{n} flaps', { n: String(row.original.flaps) })}`
              : ''}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'open' ? (
            <Can code="NetworkWatch.Edit">
              <Button size="sm" variant="outline" onClick={() => setResolving(row.original)}>
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                {t('admin.networkWatch.incidents.resolve', 'Mark resolved')}
              </Button>
            </Can>
          ) : null,
      },
    ],
    // kindLabel only depends on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const d = incidents.data;
  const filterSelect = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    items: { value: string; label: string }[],
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || ALL}
        onValueChange={(x) => {
          onChange(x && x !== ALL ? String(x) : '');
          setPage(1);
        }}
        items={[{ value: ALL, label: t('admin.networkWatch.all', 'All') }, ...items]}
      >
        <SelectTrigger id={id} className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('admin.networkWatch.all', 'All')}</SelectItem>
          {items.map((i) => (
            <SelectItem key={i.value} value={i.value}>
              {i.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.incidents.title', 'Down alerts')}
        subtitle={t(
          'admin.networkWatch.incidents.subtitle',
          'Guest spots, Wi-Fi APs and routers that stopped answering, and how long they were down.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch' },
        ]}
      />
      <WatchNav />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={t('admin.networkWatch.incidents.openSpots', 'Guest spots down')}
          value={d?.openSpots ?? '—'}
          alert={!!d?.openSpots}
        />
        <Stat
          label={t('admin.networkWatch.incidents.openAps', 'Wi-Fi APs down')}
          value={d?.openAps ?? '—'}
          alert={!!d?.openAps}
        />
        <Stat
          label={t('admin.networkWatch.incidents.openRouters', 'Routers down')}
          value={d?.openRouters ?? '—'}
          alert={!!d?.openRouters}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        {filterSelect('nw-status', t('admin.networkWatch.incidents.colStatus', 'Status'), status, setStatus, [
          { value: 'open', label: t('admin.networkWatch.incidents.down', 'Down') },
          { value: 'closed', label: t('admin.networkWatch.incidents.recovered', 'Recovered') },
        ])}
        {filterSelect('nw-kind', t('admin.networkWatch.incidents.colKind', 'Device type'), kind, setKind, [
          { value: 'guest_spot', label: kindLabel('guest_spot') },
          { value: 'wireless_ap', label: kindLabel('wireless_ap') },
          { value: 'router', label: kindLabel('router') },
        ])}
      </div>
      {incidents.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkWatch.loadFailed', 'Could not load network watch')}
          description={incidents.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => incidents.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={d?.items ?? []}
          isLoading={incidents.isLoading}
          getRowId={(r) => String(r.id)}
          pageSizeOptions={[PAGE_SIZE]}
          server={{
            page,
            pageSize: PAGE_SIZE,
            total: d?.total ?? 0,
            onPageChange: setPage,
            onPageSizeChange: () => setPage(1),
          }}
          emptyTitle={t('admin.networkWatch.incidents.empty', 'No incidents')}
          emptyDescription={t(
            'admin.networkWatch.incidents.emptyDesc',
            'Everything watched is up. Outages will show here.',
          )}
        />
      )}
      <ConfirmDialog
        open={!!resolving}
        onOpenChange={(o) => !o && setResolving(null)}
        title={t('admin.networkWatch.incidents.resolveTitle', 'Mark this incident resolved?')}
        description={t(
          'admin.networkWatch.incidents.resolveDesc',
          'No recovery message is sent. If the device is still down a new incident opens on the next check.',
        )}
        confirmLabel={t('admin.networkWatch.incidents.resolve', 'Mark resolved')}
        onConfirm={async () => {
          if (!resolving) return;
          try {
            await resolve.mutateAsync(resolving.id);
            toast.success(t('admin.networkWatch.incidents.resolved', 'Incident closed'));
          } catch {
            // The global mutation handler already showed the error.
          } finally {
            setResolving(null);
          }
        }}
      />
    </div>
  );
}
