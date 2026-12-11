'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Power } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLocale } from '@/i18n/locale-context';
import { useServerTable } from '@/features/admin/routers/hooks/useServerTable';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { RadiusNav } from '../components/RadiusNav';
import { coaResultText } from '../components/coa-text';
import { useDisconnectSession, useRadiusSessions } from '../hooks/useRadius';
import { formatDuration, sessionSeconds, when, type RadiusSession } from '../types';
import { Can } from '@/lib/permissions';

function daysAgo(n: number): string {
  const d = new Date(Date.now() - n * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/** `online` = who is connected now (refreshes every 30 s); `all` = session history in a date range. */
export function RadiusSessionsPage({ mode }: { mode: 'online' | 'all' }) {
  const { t } = useLocale();
  const table = useServerTable(25);
  const [from, setFrom] = useState(daysAgo(7));
  const [to, setTo] = useState(daysAgo(0));
  const [kick, setKick] = useState<RadiusSession | null>(null);
  const sessions = useRadiusSessions({
    state: mode,
    search: table.search,
    from: mode === 'all' ? from : undefined,
    to: mode === 'all' ? to : undefined,
    page: table.page,
    perPage: table.pageSize,
  });
  const disconnect = useDisconnectSession();

  const columns = useMemo<LegacyColumnDef<RadiusSession, unknown>[]>(() => {
    const cols: LegacyColumnDef<RadiusSession, unknown>[] = [
      {
        accessorKey: 'username',
        header: t('admin.radius.sessions.colUser', 'User'),
        enableHiding: false,
        cell: ({ row }) => {
          const s = row.original;
          return (
            <div>
              <p className="text-primary font-mono text-xs font-semibold">{s.username}</p>
              {s.customerId ? (
                <Link
                  href={`/admin/customers/${s.customerId}`}
                  className="text-muted-foreground text-xs hover:underline"
                >
                  {s.customerName ?? `#${s.customerId}`}
                </Link>
              ) : (
                <span className="text-muted-foreground text-xs">
                  {t('admin.radius.sessions.unknownCustomer', 'No matching customer')}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'framedipaddress',
        header: t('admin.radius.sessions.colIp', 'IP / MAC'),
        cell: ({ row }) => (
          <div className="font-mono text-xs">
            <p>{row.original.framedipaddress || '—'}</p>
            <p className="text-muted-foreground">{row.original.callingstationid || '—'}</p>
          </div>
        ),
      },
      {
        accessorKey: 'nasipaddress',
        header: t('admin.radius.sessions.colNas', 'NAS'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.nasipaddress}</span>,
      },
      {
        accessorKey: 'acctstarttime',
        header: t('admin.radius.sessions.colStart', 'Started'),
        cell: ({ row }) => (
          <span className="text-muted-foreground text-xs">{when(row.original.acctstarttime)}</span>
        ),
      },
      {
        id: 'duration',
        header: t('admin.radius.sessions.colDuration', 'Duration'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">
            {formatDuration(sessionSeconds(row.original))}
          </span>
        ),
      },
      {
        id: 'traffic',
        header: t('admin.radius.sessions.colTraffic', 'Down / Up'),
        cell: ({ row }) => (
          <div className="text-xs tabular-nums">
            <p className="flex items-center gap-1">
              <ArrowDown className="h-3 w-3 text-emerald-500" />
              {formatBytes(row.original.acctoutputoctets ?? 0)}
            </p>
            <p className="text-muted-foreground flex items-center gap-1">
              <ArrowUp className="h-3 w-3 text-sky-500" />
              {formatBytes(row.original.acctinputoctets ?? 0)}
            </p>
          </div>
        ),
      },
    ];
    if (mode === 'all') {
      cols.push(
        {
          accessorKey: 'acctstoptime',
          header: t('admin.radius.sessions.colStop', 'Ended'),
          cell: ({ row }) =>
            row.original.acctstoptime ? (
              <span className="text-muted-foreground text-xs">
                {when(row.original.acctstoptime)}
              </span>
            ) : (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {t('admin.radius.sessions.stillOnline', 'Online')}
              </span>
            ),
        },
        {
          accessorKey: 'acctterminatecause',
          header: t('admin.radius.sessions.colCause', 'Why it ended'),
          cell: ({ row }) => (
            <span className="text-muted-foreground text-xs">
              {row.original.acctterminatecause || '—'}
            </span>
          ),
        },
      );
    }
    cols.push({
      id: 'actions',
      header: () => <span className="sr-only">{t('common.actions', 'Actions')}</span>,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) =>
        row.original.acctstoptime ? null : (
          <div className="flex justify-end">
            <Can code="Radius.Disconnect">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setKick(row.original)}
              >
                <Power className="text-destructive mr-1 h-3.5 w-3.5" />
                {t('admin.radius.sessions.disconnect', 'Disconnect')}
              </Button>
            </Can>
          </div>
        ),
    });
    return cols;
  }, [mode, t]);

  const online = mode === 'online';

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          online
            ? t('admin.radius.sessions.onlineTitle', 'Online users')
            : t('admin.radius.sessions.historyTitle', 'Session history')
        }
        subtitle={
          online
            ? t(
                'admin.radius.sessions.onlineSubtitle',
                'Everyone connected through RADIUS right now. Refreshes every 30 seconds.',
              )
            : t(
                'admin.radius.sessions.historySubtitle',
                'Every login with its length, traffic and why it ended.',
              )
        }
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'RADIUS', url: '/admin/radius' },
          { label: online ? 'Online' : 'Sessions' },
        ]}
      />
      <RadiusNav />

      {!online ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="from">{t('admin.radius.from', 'From')}</Label>
            <Input
              id="from"
              type="date"
              value={from}
              max={to}
              onChange={(e) => {
                setFrom(e.target.value);
                table.resetPage();
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">{t('admin.radius.to', 'To')}</Label>
            <Input
              id="to"
              type="date"
              value={to}
              min={from}
              onChange={(e) => {
                setTo(e.target.value);
                table.resetPage();
              }}
            />
          </div>
        </div>
      ) : null}

      {sessions.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
          description={sessions.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => sessions.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={sessions.data?.items ?? []}
          isLoading={sessions.isLoading}
          getRowId={(r) => String(r.radacctid)}
          searchPlaceholder={t('admin.radius.sessions.search', 'Search user, IP or MAC...')}
          emptyTitle={
            online
              ? t('admin.radius.sessions.emptyOnline', 'Nobody online')
              : t('admin.radius.sessions.emptyHistory', 'No sessions in this range')
          }
          emptyDescription={t(
            'admin.radius.sessions.emptyDesc',
            'Sessions appear once routers send RADIUS accounting.',
          )}
          server={table.server(sessions.data?.total ?? 0)}
        />
      )}

      <ConfirmDialog
        open={kick !== null}
        onOpenChange={(o) => !o && setKick(null)}
        title={t('admin.radius.sessions.kickTitle', 'Disconnect {user}?', {
          user: kick?.username ?? '',
        })}
        description={t(
          'admin.radius.sessions.kickDesc',
          'The router drops this session now. The user can log in again unless the account is blocked.',
        )}
        confirmLabel={t('admin.radius.sessions.disconnect', 'Disconnect')}
        destructive
        onConfirm={() => {
          if (!kick) return;
          disconnect.mutate(kick.radacctid, {
            onSuccess: (res) => {
              const text = coaResultText(res, t);
              if (res.result === 'ack') toast.success(text);
              else toast.warning(text);
            },
          });
          setKick(null);
        }}
      />
    </div>
  );
}
