'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Pencil, Plus, Radio, Settings2, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { RadiusNav } from '../components/RadiusNav';
import { NasFormDialog } from '../components/NasFormDialog';
import { useConfigureNas, useDeleteNas, useNasList } from '../hooks/useRadius';
import { when, type Nas } from '../types';
import { Can } from '@/lib/permissions';

export function RadiusNasPage() {
  const { t } = useLocale();
  const list = useNasList();
  const configure = useConfigureNas();
  const remove = useDeleteNas();
  const [editing, setEditing] = useState<Nas | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Nas | null>(null);

  const openForm = (nas: Nas | null) => {
    setEditing(nas);
    setFormOpen(true);
  };

  const columns = useMemo<LegacyColumnDef<Nas, unknown>[]>(
    () => [
      {
        accessorKey: 'nasname',
        header: t('admin.radius.nas.colNas', 'NAS'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 border-primary/20 text-primary flex h-8 w-8 items-center justify-center rounded-lg border">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <p className="text-foreground text-sm font-semibold">
                {row.original.shortname || row.original.nasname}
              </p>
              <p className="text-muted-foreground font-mono text-xs">{row.original.nasname}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'routerName',
        header: t('admin.radius.nas.colRouter', 'Router'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.routerName ?? t('admin.radius.nas.noRouter', 'Not linked')}
          </span>
        ),
      },
      {
        accessorKey: 'onlineSessions',
        header: t('admin.radius.nas.colOnline', 'Online'),
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">{formatCount(row.original.onlineSessions)}</span>
        ),
      },
      {
        accessorKey: 'lastAccountingAt',
        header: t('admin.radius.nas.colLastSeen', 'Last accounting'),
        cell: ({ row }) => (
          <span className="text-muted-foreground text-xs">
            {when(row.original.lastAccountingAt)}
          </span>
        ),
      },
      {
        accessorKey: 'coaPort',
        header: t('admin.radius.nas.colCoa', 'CoA port'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.coaPort}</span>,
      },
      {
        accessorKey: 'status',
        header: t('admin.radius.nas.colStatus', 'Status'),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">{t('common.actions', 'Actions')}</span>,
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const n = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Can code="Radius.Nas">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={!n.routerId || configure.isPending}
                  title={
                    n.routerId ? undefined : t('admin.radius.nas.linkFirst', 'Link a router first')
                  }
                  onClick={() =>
                    configure.mutate(n.id, {
                      onSuccess: () =>
                        toast.success(
                          t('admin.radius.nas.configureQueued', 'Queued: RADIUS setup on {name}', {
                            name: n.routerName ?? n.nasname,
                          }),
                        ),
                    })
                  }
                >
                  <Settings2 className="mr-1 h-3.5 w-3.5" />
                  {t('admin.radius.nas.configure', 'Configure router')}
                </Button>
              </Can>
              <Can code="Radius.Nas">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('admin.radius.nas.edit', 'Edit')}
                  onClick={() => openForm(n)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </Can>
              <Can code="Radius.Nas">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('admin.radius.nas.delete', 'Delete')}
                  onClick={() => setDeleting(n)}
                >
                  <Trash2 className="text-destructive h-4 w-4" />
                </Button>
              </Can>
            </div>
          );
        },
      },
    ],
    [configure, t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.radius.nas.title', 'NAS clients')}
        subtitle={t(
          'admin.radius.nas.subtitle',
          'Routers allowed to ask this RADIUS server. Each has its own shared secret.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'RADIUS', url: '/admin/radius' },
          { label: 'NAS' },
        ]}
        actions={
          <Can code="Radius.Nas">
            <Button size="sm" onClick={() => openForm(null)}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.radius.nas.add', 'Add NAS')}
            </Button>
          </Can>
        }
      />
      <RadiusNav />

      {list.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.radius.loadFailed', 'Could not load RADIUS')}
          description={list.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => list.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={list.data ?? []}
          isLoading={list.isLoading}
          getRowId={(r) => String(r.id)}
          searchKey="nasname"
          searchPlaceholder={t('admin.radius.nas.search', 'Search by IP...')}
          emptyTitle={t('admin.radius.nas.empty', 'No NAS yet')}
          emptyDescription={t(
            'admin.radius.nas.emptyDesc',
            'Add each router by the IP it sends RADIUS from, then press Configure router.',
          )}
        />
      )}

      <NasFormDialog open={formOpen} onOpenChange={setFormOpen} nas={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.radius.nas.deleteTitle', 'Remove this NAS?')}
        description={t(
          'admin.radius.nas.deleteDesc',
          'Logins from {ip} will be refused. Sessions already online stay until they reconnect.',
          { ip: deleting?.nasname ?? '' },
        )}
        confirmLabel={t('admin.radius.nas.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.radius.nas.deleted', 'NAS removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
