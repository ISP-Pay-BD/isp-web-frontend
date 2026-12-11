'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { ApFormDialog } from '../components/ApFormDialog';
import { useAccessPoints, useDeleteAp } from '../hooks/useWireless';
import type { AccessPoint } from '../types';
import { Can } from '@/components/shared';

export function WirelessApsPage() {
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  const aps = useAccessPoints(siteId);
  const remove = useDeleteAp();
  const [editing, setEditing] = useState<AccessPoint | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<AccessPoint | null>(null);

  const columns = useMemo<LegacyColumnDef<AccessPoint, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.wireless.aps.colName', 'Access point'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-foreground text-sm font-medium">{row.original.name}</p>
            <p className="text-muted-foreground font-mono text-xs">{row.original.macAddress}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.wireless.aps.colStatus', 'Status'),
        cell: ({ row }) => {
          const s = row.original.status;
          return (
            <div>
              <Badge
                variant="outline"
                tone={s === 'up' ? 'success' : s === 'down' ? 'danger' : 'neutral'}
              >
                {s === 'up'
                  ? t('admin.wireless.aps.up', 'Up')
                  : s === 'down'
                    ? t('admin.wireless.aps.down', 'Down')
                    : t('admin.wireless.aps.unknown', 'Never seen')}
              </Badge>
              {s === 'down' && row.original.wentDownAt ? (
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {when(row.original.wentDownAt)}
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: 'siteName',
        header: t('admin.wireless.aps.colSite', 'Site'),
        cell: ({ row }) => <span className="text-xs">{row.original.siteName ?? '—'}</span>,
      },
      {
        accessorKey: 'clients',
        header: t('admin.wireless.aps.colClients', 'Clients'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{row.original.clients}</span>
        ),
      },
      {
        accessorKey: 'channel',
        header: t('admin.wireless.aps.colRadio', 'Channel / power'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.channel ?? '—'}
            {row.original.txPower ? ` · ${row.original.txPower}` : ''}
          </span>
        ),
      },
      {
        accessorKey: 'model',
        header: t('admin.wireless.aps.colModel', 'Model'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.model ?? '—'}</p>
            <p className="text-muted-foreground font-mono">
              {row.original.ipAddress ?? ''}{' '}
              {row.original.firmware ? `v${row.original.firmware}` : ''}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'environment',
        header: t('admin.wireless.aps.colEnv', 'Placement'),
        cell: ({ row }) =>
          row.original.environment === 'outdoor'
            ? t('admin.wireless.outdoor', 'Outdoor')
            : t('admin.wireless.indoor', 'Indoor'),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Can code="Wireless.Manage">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.edit', 'Edit')}
                onClick={() => {
                  setEditing(row.original);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Can>
            <Can code="Wireless.Manage">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.delete', 'Delete')}
                onClick={() => setDeleting(row.original)}
              >
                <Trash2 className="text-destructive h-4 w-4" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.aps.title', 'Access points')}
        subtitle={t(
          'admin.wireless.aps.subtitle',
          'Every AP on your controllers, checked every minute. A down AP sends an SMS to the site alert number.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'Access points' },
        ]}
        actions={
          <Can code="Wireless.Manage">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.wireless.aps.add', 'Add AP')}
            </Button>
          </Can>
        }
      />
      <WirelessNav />
      {aps.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={aps.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => aps.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={aps.data ?? []}
          isLoading={aps.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.wireless.aps.search', 'Search name or MAC...')}
          emptyTitle={t('admin.wireless.aps.empty', 'No access points yet')}
          emptyDescription={t(
            'admin.wireless.aps.emptyDesc',
            'APs appear here once they join a site’s controller.',
          )}
          toolbarActions={<SiteSelect value={siteId} onChange={setSiteId} />}
        />
      )}
      <ApFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        ap={editing}
        defaultSiteId={siteId}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.wireless.aps.deleteTitle', 'Remove this access point?')}
        description={t(
          'admin.wireless.aps.deleteDesc',
          'If {name} is still connected to the controller it is added back at the next check.',
          { name: deleting?.name ?? '' },
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.wireless.aps.deleted', 'Access point removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
