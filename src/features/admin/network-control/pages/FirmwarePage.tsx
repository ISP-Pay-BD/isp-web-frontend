'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Ban, ListTree, Pause, Pencil, Play, Plus, Rocket, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { NetworkControlNav } from '../components/NetworkControlNav';
import { ImageFormDialog } from '../components/ImageFormDialog';
import { RolloutFormDialog } from '../components/RolloutFormDialog';
import { RolloutDevicesDialog } from '../components/RolloutDevicesDialog';
import { ProgressBar } from '../components/Field';
import {
  useDeleteImage,
  useFirmwareImages,
  useInventory,
  useRolloutAction,
  useRollouts,
} from '../hooks/useNetworkControl';
import {
  bytes,
  fmtUtc,
  rolloutProgress,
  rolloutTone,
  type FirmwareImage,
  type InventoryRow,
  type Rollout,
  type RolloutStatus,
} from '../types';
import { Can } from '@/lib/permissions';

export function FirmwarePage() {
  const { t } = useLocale();
  const images = useFirmwareImages();
  const inventory = useInventory();
  const rollouts = useRollouts();
  const removeImage = useDeleteImage();
  const action = useRolloutAction();
  const [editing, setEditing] = useState<FirmwareImage | null>(null);
  const [imageOpen, setImageOpen] = useState(false);
  const [rolloutOpen, setRolloutOpen] = useState(false);
  const [deleting, setDeleting] = useState<FirmwareImage | null>(null);
  const [cancelling, setCancelling] = useState<Rollout | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  const statusLabel: Record<RolloutStatus, string> = {
    scheduled: t('admin.networkControl.rollout.scheduled', 'Scheduled'),
    running: t('admin.networkControl.rollout.running', 'Running'),
    paused: t('admin.networkControl.rollout.paused', 'Paused'),
    completed: t('admin.networkControl.rollout.completed', 'Completed'),
    cancelled: t('admin.networkControl.rollout.cancelled', 'Cancelled'),
  };

  const models = useMemo(
    () =>
      [
        ...new Set((inventory.data ?? []).map((r) => r.model).filter((m): m is string => !!m)),
      ].sort(),
    [inventory.data],
  );

  const run = (id: number, a: 'pause' | 'resume' | 'cancel') =>
    action.mutate(
      { id, action: a },
      {
        onSuccess: () =>
          toast.success(
            a === 'pause'
              ? t('admin.networkControl.rollout.pausedToast', 'Rollout paused')
              : a === 'resume'
                ? t('admin.networkControl.rollout.resumedToast', 'Rollout resumed')
                : t('admin.networkControl.rollout.cancelledToast', 'Rollout cancelled'),
          ),
        onError: (error) => handleApiError(error),
      },
    );

  const imageColumns = useMemo<LegacyColumnDef<FirmwareImage, unknown>[]>(
    () => [
      {
        accessorKey: 'model',
        header: t('admin.networkControl.firmware.colModel', 'Model'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-foreground font-mono text-xs font-medium">{row.original.model}</p>
            <p className="text-muted-foreground text-xs">
              {row.original.vendor === 'openwrt' ? 'OpenWrt' : 'MikroTik'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'version',
        header: t('admin.networkControl.firmware.colVersion', 'Version'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.version}</span>,
      },
      {
        accessorKey: 'sizeBytes',
        header: t('admin.networkControl.firmware.colSize', 'Size'),
        cell: ({ row }) => (
          <span className="text-xs tabular-nums">{bytes(row.original.sizeBytes)}</span>
        ),
      },
      {
        accessorKey: 'sha256',
        header: 'SHA-256',
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs" title={row.original.sha256}>
            {row.original.sha256.slice(0, 12)}…
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: t('admin.networkControl.firmware.colActive', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.active ? 'success' : 'neutral'}>
            {row.original.active
              ? t('admin.networkControl.firmware.ready', 'Ready')
              : t('admin.networkControl.firmware.inactive', 'Inactive')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Can code="NetworkControl.Edit">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.edit', 'Edit')}
                onClick={() => {
                  setEditing(row.original);
                  setImageOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Can>
            <Can code="NetworkControl.Edit">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.delete', 'Delete')}
                disabled={row.original.rollouts > 0}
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

  const inventoryColumns = useMemo<LegacyColumnDef<InventoryRow, unknown>[]>(
    () => [
      {
        accessorKey: 'spotName',
        header: t('admin.networkControl.firmware.colRouter', 'Router'),
        enableHiding: false,
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.spotName}</span>,
      },
      {
        accessorKey: 'model',
        header: t('admin.networkControl.firmware.colModel', 'Model'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.model ?? '—'}</span>,
      },
      {
        accessorKey: 'firmwareVersion',
        header: t('admin.networkControl.firmware.colVersion', 'Version'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.firmwareVersion ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'lastSeenAt',
        header: t('admin.networkControl.firmware.colSeen', 'Last check-in'),
        cell: ({ row }) => (
          <span className="text-muted-foreground text-xs">{fmtUtc(row.original.lastSeenAt)}</span>
        ),
      },
    ],
    [t],
  );

  const list = rollouts.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkControl.firmware.title', 'Firmware rollout')}
        subtitle={t(
          'admin.networkControl.firmware.subtitle',
          'Upgrade router firmware in batches. A rollout pauses itself when too many routers fail.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          {
            label: t('admin.networkControl.title', 'Network control'),
            url: '/admin/network-control',
          },
          { label: t('admin.networkControl.nav.firmware', 'Firmware') },
        ]}
        actions={
          <div className="flex gap-2">
            <Can code="NetworkControl.Edit">
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setImageOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                {t('admin.networkControl.firmware.addImage', 'Register firmware')}
              </Button>
            </Can>
            <Can code="NetworkControl.Edit">
              <Button
                onClick={() => setRolloutOpen(true)}
                disabled={!images.data?.some((i) => i.active)}
              >
                <Rocket className="mr-1.5 h-4 w-4" />
                {t('admin.networkControl.firmware.newRollout', 'New rollout')}
              </Button>
            </Can>
          </div>
        }
      />
      <NetworkControlNav />

      <section className="space-y-3">
        <h2 className="text-foreground text-sm font-semibold">
          {t('admin.networkControl.firmware.rollouts', 'Rollouts')}
        </h2>
        {rollouts.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.networkControl.loadFailed', 'Could not load network control')}
            description={rollouts.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => rollouts.refetch()}
          />
        ) : rollouts.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : list.length === 0 ? (
          <EmptyState
            title={t('admin.networkControl.firmware.noRollouts', 'No rollouts yet')}
            description={t(
              'admin.networkControl.firmware.noRolloutsDesc',
              'Register a firmware image, then start a rollout to the routers of that model.',
            )}
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {list.map((r) => {
              const p = rolloutProgress(r);
              return (
                <Card key={r.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-sm">{r.name}</CardTitle>
                      <p className="text-muted-foreground font-mono text-xs">
                        {r.model} · {r.version}
                      </p>
                    </div>
                    <Badge variant="outline" tone={rolloutTone(r.status)}>
                      {statusLabel[r.status]}
                    </Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ProgressBar
                      ok={p.ok}
                      bad={p.bad}
                      done={p.done}
                      label={t('admin.networkControl.firmware.progress', 'Progress')}
                    />
                    <p className="text-muted-foreground text-xs">
                      {t(
                        'admin.networkControl.firmware.counts',
                        '{ok} upgraded · {bad} failed · {busy} in progress · {waiting} waiting of {total}',
                        {
                          ok: r.success,
                          bad: r.failed,
                          busy: r.pending + r.downloading,
                          waiting: r.queued,
                          total: r.total,
                        },
                      )}
                    </p>
                    {r.status === 'scheduled' ? (
                      <p className="text-xs">
                        {t('admin.networkControl.firmware.startsAt', 'Starts {when}', {
                          when: fmtUtc(r.scheduledAt),
                        })}
                      </p>
                    ) : null}
                    {r.pausedReason ? (
                      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-xs">
                        {r.pausedReason}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setViewing(r.id)}>
                        <ListTree className="mr-1.5 h-3.5 w-3.5" />
                        {t('admin.networkControl.firmware.devices', 'Routers')}
                      </Button>
                      {r.status === 'running' || r.status === 'scheduled' ? (
                        <Can code="NetworkControl.Edit">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={action.isPending}
                            onClick={() => run(r.id, 'pause')}
                          >
                            <Pause className="mr-1.5 h-3.5 w-3.5" />
                            {t('admin.networkControl.rollout.pause', 'Pause')}
                          </Button>
                        </Can>
                      ) : null}
                      {r.status === 'paused' ? (
                        <Can code="NetworkControl.Edit">
                          <Button
                            size="sm"
                            disabled={action.isPending}
                            onClick={() => run(r.id, 'resume')}
                          >
                            <Play className="mr-1.5 h-3.5 w-3.5" />
                            {t('admin.networkControl.rollout.resume', 'Resume')}
                          </Button>
                        </Can>
                      ) : null}
                      {r.status !== 'completed' && r.status !== 'cancelled' ? (
                        <Can code="NetworkControl.Edit">
                          <Button size="sm" variant="ghost" onClick={() => setCancelling(r)}>
                            <Ban className="text-destructive mr-1.5 h-3.5 w-3.5" />
                            {t('admin.networkControl.rollout.cancel', 'Cancel')}
                          </Button>
                        </Can>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-foreground text-sm font-semibold">
          {t('admin.networkControl.firmware.images', 'Firmware images')}
        </h2>
        <DataTable
          columns={imageColumns}
          data={images.data ?? []}
          isLoading={images.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.networkControl.firmware.searchImages', 'Search firmware...')}
          emptyTitle={t('admin.networkControl.firmware.noImages', 'No firmware registered')}
          emptyDescription={t(
            'admin.networkControl.firmware.noImagesDesc',
            'Add the download link and sha256 of a sysupgrade image or RouterOS package.',
          )}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-foreground text-sm font-semibold">
          {t('admin.networkControl.firmware.inventory', 'Routers with the agent')}
        </h2>
        <DataTable
          columns={inventoryColumns}
          data={inventory.data ?? []}
          isLoading={inventory.isLoading}
          getRowId={(r) => String(r.spotId)}
          searchPlaceholder={t('admin.networkControl.firmware.searchRouters', 'Search routers...')}
          emptyTitle={t('admin.networkControl.firmware.noRouters', 'No routers yet')}
          emptyDescription={t(
            'admin.networkControl.firmware.noRoutersDesc',
            'Routers appear here after their agent checks in.',
          )}
        />
      </section>

      <ImageFormDialog
        open={imageOpen}
        onOpenChange={setImageOpen}
        image={editing}
        models={models}
      />
      <RolloutFormDialog
        open={rolloutOpen}
        onOpenChange={setRolloutOpen}
        images={images.data ?? []}
        inventory={inventory.data ?? []}
      />
      <RolloutDevicesDialog id={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.networkControl.firmware.deleteTitle', 'Delete this firmware?')}
        description={t(
          'admin.networkControl.firmware.deleteDesc',
          'Only firmware that no rollout used can be deleted.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          removeImage.mutate(deleting.id, {
            onSuccess: () =>
              toast.success(t('admin.networkControl.firmware.deleted', 'Firmware deleted')),
            onError: (error) => handleApiError(error),
          });
          setDeleting(null);
        }}
      />
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={t('admin.networkControl.rollout.cancelTitle', 'Cancel this rollout?')}
        description={t(
          'admin.networkControl.rollout.cancelDesc',
          'Routers that have not started stay on their firmware. Routers already upgrading finish on their own.',
        )}
        confirmLabel={t('admin.networkControl.rollout.cancel', 'Cancel')}
        destructive
        onConfirm={() => {
          if (cancelling) run(cancelling.id, 'cancel');
          setCancelling(null);
        }}
      />
    </div>
  );
}
