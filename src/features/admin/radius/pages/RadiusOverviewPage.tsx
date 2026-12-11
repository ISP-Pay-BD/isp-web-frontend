'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import {
  Activity,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { RadiusNav } from '../components/RadiusNav';
import { RadiusStat } from '../components/RadiusStat';
import { useCoaLog, useRadiusStatus, useSyncAll } from '../hooks/useRadius';
import { coaTone, when, type CoaLogRow, type RadiusStatus } from '../types';
import { Can } from '@/lib/permissions';

function ServerHealth({ status }: { status: RadiusStatus }) {
  const { t } = useLocale();
  const s = status.settings;
  const steps = [
    {
      done: s.enabled,
      label: t('admin.radius.overview.stepEnable', 'Turn RADIUS on and set the server host'),
    },
    {
      done: status.nasCount > 0,
      label: t('admin.radius.overview.stepNas', 'Add your routers as NAS clients'),
    },
    {
      done: status.syncedUsers > 0,
      label: t('admin.radius.overview.stepSync', 'Sync customers into RADIUS'),
    },
    {
      done: status.onlineSessions > 0,
      label: t('admin.radius.overview.stepOnline', 'First users log in through RADIUS'),
    },
  ];
  const reachable = status.serverReachable;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="border-border/60 bg-card/60 rounded-xl border p-5 shadow-sm backdrop-blur-sm lg:col-span-1">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl border',
              reachable === true &&
                'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
              reachable === false &&
                'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
              reachable === null && 'border-border bg-muted text-muted-foreground',
            )}
          >
            {reachable === false ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-foreground text-sm font-semibold">
              {!s.enabled
                ? t('admin.radius.overview.off', 'RADIUS is off')
                : reachable === true
                  ? t('admin.radius.overview.up', 'Server answering')
                  : reachable === false
                    ? t('admin.radius.overview.down', 'Server not answering')
                    : t('admin.radius.overview.unknown', 'Not checked')}
            </p>
            <p className="text-muted-foreground truncate font-mono text-xs">
              {s.serverHost
                ? `${s.serverHost}:${s.authPort}/${s.acctPort}`
                : t('admin.radius.overview.noHost', 'No server host set')}
            </p>
          </div>
        </div>
        {status.serverLatencyMs !== null ? (
          <p className="text-muted-foreground mt-3 text-xs">
            {t('admin.radius.overview.latency', 'Answered in {ms} ms', {
              ms: status.serverLatencyMs,
            })}
          </p>
        ) : null}
        {status.serverError ? (
          <p className="text-destructive mt-3 text-xs break-words">{status.serverError}</p>
        ) : null}
        <p className="text-muted-foreground mt-3 text-xs">
          {t('admin.radius.overview.lastFullSync', 'Last full sync: {at}', {
            at: when(s.lastFullSyncAt),
          })}
        </p>
      </div>

      <div className="border-border/60 bg-card/60 rounded-xl border p-5 shadow-sm backdrop-blur-sm lg:col-span-2">
        <p className="text-foreground text-sm font-semibold">
          {t('admin.radius.overview.setupTitle', 'Setup')}
        </p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2">
          {steps.map((step, i) => (
            <li
              key={step.label}
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                step.done ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-border/60',
              )}
            >
              {step.done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <span className="text-muted-foreground mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-xs">
                  {i + 1}
                </span>
              )}
              <span className={step.done ? 'text-muted-foreground' : 'text-foreground'}>
                {step.label}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/admin/radius/settings"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            {t('admin.radius.overview.openSettings', 'Settings')}
          </Link>
          <Link
            href="/admin/radius/nas"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            {t('admin.radius.overview.openNas', 'NAS clients')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RadiusOverviewPage() {
  const { t } = useLocale();
  const status = useRadiusStatus();
  const coaLog = useCoaLog();
  const sync = useSyncAll();

  const runSync = () =>
    sync.mutate(undefined, {
      onSuccess: (r) =>
        toast.success(
          t(
            'admin.radius.overview.synced',
            'Synced {synced}, removed {removed}, no password {skipped}, disconnected {disc}',
            {
              synced: r.synced,
              removed: r.removed,
              skipped: r.skippedNoPassword,
              disc: r.disconnected,
            },
          ),
        ),
    });

  const columns = useMemo<LegacyColumnDef<CoaLogRow, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.radius.overview.colTime', 'Time'),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {when(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'username',
        header: t('admin.radius.overview.colUser', 'User'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-primary font-mono text-xs font-semibold">
            {row.original.username}
          </span>
        ),
      },
      {
        accessorKey: 'kind',
        header: t('admin.radius.overview.colAction', 'Action'),
        cell: ({ row }) =>
          row.original.kind === 'coa'
            ? t('admin.radius.overview.kindCoa', 'Speed change')
            : t('admin.radius.overview.kindDisconnect', 'Disconnect'),
      },
      {
        accessorKey: 'result',
        header: t('admin.radius.overview.colResult', 'Result'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={coaTone(row.original.result)}>
            {row.original.result === 'ack' ? (
              <CheckCircle2 className="mr-1 h-3 w-3" />
            ) : (
              <XCircle className="mr-1 h-3 w-3" />
            )}
            {row.original.result}
          </Badge>
        ),
      },
      {
        accessorKey: 'detail',
        header: t('admin.radius.overview.colDetail', 'Detail'),
        cell: ({ row }) => (
          <span className="text-muted-foreground text-xs">{row.original.detail ?? '—'}</span>
        ),
      },
    ],
    [t],
  );

  if (status.isLoading) return <PageSkeleton variant="dashboard" />;
  if (status.isError || !status.data) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
        description={status.error?.message}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => status.refetch()}
      />
    );
  }
  const d = status.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.radius.title', 'RADIUS (AAA)')}
        subtitle={t(
          'admin.radius.subtitle',
          'Who may log in, at what speed, and for how long — checked by your own RADIUS server on every PPPoE login',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network' },
          { label: 'RADIUS' },
        ]}
        actions={
          <Can code="Radius.Settings">
            <Button size="sm" onClick={runSync} disabled={sync.isPending || !d.settings.enabled}>
              <RefreshCw className={cn('mr-1.5 h-4 w-4', sync.isPending && 'animate-spin')} />
              {t('admin.radius.overview.syncAll', 'Sync all customers')}
            </Button>
          </Can>
        }
      />
      <RadiusNav />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <RadiusStat
          label={t('admin.radius.overview.kpiOnline', 'Online now')}
          value={formatCount(d.onlineSessions)}
          icon={Activity}
          tone="text-emerald-500"
        />
        <RadiusStat
          label={t('admin.radius.overview.kpiUsers', 'Users in RADIUS')}
          value={formatCount(d.syncedUsers)}
          icon={Users}
        />
        <RadiusStat
          label={t('admin.radius.overview.kpiNas', 'NAS clients')}
          value={formatCount(d.nasCount)}
          icon={Server}
        />
        <RadiusStat
          label={t('admin.radius.overview.kpiAccepts', 'Logins (24h)')}
          value={formatCount(d.authAccepts24h)}
          icon={KeyRound}
          tone="text-sky-500"
        />
        <RadiusStat
          label={t('admin.radius.overview.kpiRejects', 'Rejected (24h)')}
          value={formatCount(d.authRejects24h)}
          icon={ShieldAlert}
          tone="text-rose-500"
        />
      </div>

      <ServerHealth status={d} />

      <div className="space-y-3">
        <h2 className="text-foreground text-sm font-semibold">
          {t('admin.radius.overview.coaTitle', 'Recent disconnects and speed changes')}
        </h2>
        {coaLog.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.radius.overview.coaFailed', 'Could not load the log')}
            description={coaLog.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => coaLog.refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            data={coaLog.data ?? []}
            isLoading={coaLog.isLoading}
            getRowId={(r) => String(r.id)}
            searchKey="username"
            searchPlaceholder={t('admin.radius.overview.searchUser', 'Search user...')}
            emptyTitle={t('admin.radius.overview.coaEmpty', 'Nothing yet')}
            emptyDescription={t(
              'admin.radius.overview.coaEmptyDesc',
              'Disconnects and speed changes sent to routers show here with the router’s answer.',
            )}
          />
        )}
      </div>
    </div>
  );
}
