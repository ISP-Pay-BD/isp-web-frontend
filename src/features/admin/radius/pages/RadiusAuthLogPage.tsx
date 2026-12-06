'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { CheckCircle2, XCircle } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { useServerTable } from '@/features/admin/routers/hooks/useServerTable';
import { RadiusNav } from '../components/RadiusNav';
import { useRadiusAuthLog, type AuthLogParams } from '../hooks/useRadius';
import { when, type AuthLogRow } from '../types';

export function RadiusAuthLogPage() {
  const { t } = useLocale();
  const table = useServerTable(25);
  const [reply, setReply] = useState<AuthLogParams['reply']>('');
  const log = useRadiusAuthLog({
    reply,
    search: table.search,
    page: table.page,
    perPage: table.pageSize,
  });

  const filters: { value: AuthLogParams['reply']; label: string }[] = [
    { value: '', label: t('admin.radius.auth.all', 'All') },
    { value: 'Access-Accept', label: t('admin.radius.auth.accepted', 'Accepted') },
    { value: 'Access-Reject', label: t('admin.radius.auth.rejected', 'Rejected') },
  ];

  const columns = useMemo<LegacyColumnDef<AuthLogRow, unknown>[]>(
    () => [
      {
        accessorKey: 'authdate',
        header: t('admin.radius.auth.colTime', 'Time'),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {when(row.original.authdate)}
          </span>
        ),
      },
      {
        accessorKey: 'username',
        header: t('admin.radius.auth.colUser', 'User'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-primary font-mono text-xs font-semibold">
            {row.original.username || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'reply',
        header: t('admin.radius.auth.colResult', 'Result'),
        cell: ({ row }) =>
          row.original.reply === 'Access-Accept' ? (
            <Badge variant="outline" tone="success">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              {t('admin.radius.auth.accepted', 'Accepted')}
            </Badge>
          ) : (
            <Badge variant="outline" tone="danger">
              <XCircle className="mr-1 h-3 w-3" />
              {t('admin.radius.auth.rejected', 'Rejected')}
            </Badge>
          ),
      },
      {
        accessorKey: 'callingstationid',
        header: t('admin.radius.auth.colMac', 'Device (MAC)'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.callingstationid || '—'}</span>
        ),
      },
      {
        accessorKey: 'nasipaddress',
        header: t('admin.radius.auth.colNas', 'NAS'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.nasipaddress}</span>,
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.radius.auth.title', 'Login attempts')}
        subtitle={t(
          'admin.radius.auth.subtitle',
          'Every PPPoE login the RADIUS server answered. A reject usually means a wrong password, an expired account or a second device.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'RADIUS', url: '/admin/radius' },
          { label: 'Auth log' },
        ]}
      />
      <RadiusNav />

      {log.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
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
          searchPlaceholder={t('admin.radius.auth.search', 'Search user or MAC...')}
          emptyTitle={t('admin.radius.auth.empty', 'No login attempts yet')}
          emptyDescription={t(
            'admin.radius.auth.emptyDesc',
            'Attempts appear once routers send logins to RADIUS.',
          )}
          server={table.server(log.data?.total ?? 0)}
          toolbarActions={
            <div className="bg-muted/60 flex gap-1 rounded-lg p-1">
              {filters.map((f) => (
                <Button
                  key={f.value || 'all'}
                  size="sm"
                  variant={reply === f.value ? 'default' : 'ghost'}
                  onClick={() => {
                    setReply(f.value);
                    table.resetPage();
                  }}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          }
        />
      )}
    </div>
  );
}
