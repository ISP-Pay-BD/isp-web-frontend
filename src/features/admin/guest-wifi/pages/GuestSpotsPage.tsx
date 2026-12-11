'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { KeyRound, Pencil, Plus, PowerOff } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { SpotRatingBadge } from '@/features/admin/guest-experience/components/SpotRatingBadge';
import { GuestNav } from '../components/GuestNav';
import { SpotFormDialog } from '../components/SpotFormDialog';
import { SecretDialog } from '../components/SecretDialog';
import { useDisableSpot, useGuestSpots, useRotateToken } from '../hooks/useGuestWifi';
import { hhmm, speed, spotTone, taka, type GuestSpot } from '../types';

export function GuestSpotsPage() {
  const { t } = useLocale();
  const spots = useGuestSpots();
  const disable = useDisableSpot();
  const rotate = useRotateToken();
  const [editing, setEditing] = useState<GuestSpot | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [disabling, setDisabling] = useState<GuestSpot | null>(null);
  const [secret, setSecret] = useState<{
    token: string;
    code: string;
    kind: GuestSpot['deviceKind'];
  } | null>(null);

  const statusLabel = (s: GuestSpot['status']) =>
    s === 'active'
      ? t('admin.guestWifi.spots.online', 'Online')
      : s === 'offline'
        ? t('admin.guestWifi.spots.offline', 'Offline')
        : s === 'pending'
          ? t('admin.guestWifi.spots.pending', 'Waiting for agent')
          : t('admin.guestWifi.spots.disabled', 'Disabled');

  const columns = useMemo<LegacyColumnDef<GuestSpot, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.guestWifi.spots.colName', 'Spot'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-foreground text-sm font-medium">{row.original.name}</p>
            <p className="text-muted-foreground font-mono text-xs">
              {row.original.code} · {row.original.deviceKind}
            </p>
            <SpotRatingBadge spotId={row.original.id} />
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestWifi.spots.colStatus', 'Status'),
        cell: ({ row }) => (
          <div className="text-xs">
            <Badge variant="outline" tone={spotTone(row.original.status)}>
              {statusLabel(row.original.status)}
            </Badge>
            <p className="text-muted-foreground mt-0.5">
              {row.original.lastSeenAt ? when(row.original.lastSeenAt) : '—'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'ownerName',
        header: t('admin.guestWifi.spots.colOwner', 'Owner'),
        cell: ({ row }) => <span className="text-xs">{row.original.ownerName ?? '—'}</span>,
      },
      {
        accessorKey: 'guestsOnline',
        header: t('admin.guestWifi.spots.colGuests', 'Guests'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.guestsOnline}/{row.original.maxGuests}
          </span>
        ),
      },
      {
        accessorKey: 'sharingEnabled',
        header: t('admin.guestWifi.spots.colSharing', 'Sharing'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>
              {row.original.sharingEnabled
                ? t('admin.guestWifi.spots.sharingOn', 'On')
                : t('admin.guestWifi.spots.sharingOff', 'Off')}
            </p>
            {row.original.scheduleEnabled ? (
              <p className="text-muted-foreground font-mono">
                {hhmm(row.original.scheduleFrom)}–{hhmm(row.original.scheduleTo)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'guestDownKbps',
        header: t('admin.guestWifi.spots.colSpeed', 'Guest speed'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            ↓{speed(row.original.guestDownKbps)} ↑{speed(row.original.guestUpKbps)}
          </span>
        ),
      },
      {
        accessorKey: 'revenue30dCents',
        header: t('admin.guestWifi.spots.colRevenue', 'Sales 30 d'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {taka(row.original.revenue30dCents)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Can code="GuestWifi.Configure">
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
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('admin.guestWifi.spots.rotate', 'New agent token')}
                disabled={row.original.status === 'disabled' || rotate.isPending}
                onClick={() =>
                  rotate.mutate(row.original.id, {
                    onSuccess: (r) =>
                      setSecret({
                        token: r.agentToken,
                        code: row.original.code,
                        kind: row.original.deviceKind,
                      }),
                  })
                }
              >
                <KeyRound className="h-4 w-4" />
              </Button>
            </Can>
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('admin.guestWifi.spots.disable', 'Disable')}
                disabled={row.original.status === 'disabled'}
                onClick={() => setDisabling(row.original)}
              >
                <PowerOff className="text-destructive h-4 w-4" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    // statusLabel only depends on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, rotate.isPending],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.spots.title', 'Guest Wi-Fi spots')}
        subtitle={t(
          'admin.guestWifi.spots.subtitle',
          'Routers that share guest Wi-Fi. The agent on each one checks in every minute.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Spots' },
        ]}
        actions={
          <Can code="GuestWifi.Configure">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.guestWifi.spots.add', 'Add spot')}
            </Button>
          </Can>
        }
      />
      <GuestNav />
      {spots.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={spots.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => spots.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={spots.data ?? []}
          isLoading={spots.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestWifi.spots.search', 'Search spot, code or owner...')}
          emptyTitle={t('admin.guestWifi.spots.empty', 'No spots yet')}
          emptyDescription={t(
            'admin.guestWifi.spots.emptyDesc',
            "Add a customer's router as a spot, then install the agent on it.",
          )}
        />
      )}
      <SpotFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        spot={editing}
        onCreated={(saved) =>
          saved.agentToken &&
          setSecret({ token: saved.agentToken, code: saved.spot.code, kind: saved.spot.deviceKind })
        }
      />
      <SecretDialog
        open={secret !== null}
        onOpenChange={(o) => !o && setSecret(null)}
        token={secret?.token ?? null}
        spotCode={secret?.code ?? null}
        deviceKind={secret?.kind ?? null}
      />
      <ConfirmDialog
        open={disabling !== null}
        onOpenChange={(o) => !o && setDisabling(null)}
        title={t('admin.guestWifi.spots.disableTitle', 'Disable this spot?')}
        description={t(
          'admin.guestWifi.spots.disableDesc',
          'The agent token stops working and guests can no longer buy passes at {name}. Sales history is kept.',
          { name: disabling?.name ?? '' },
        )}
        confirmLabel={t('admin.guestWifi.spots.disable', 'Disable')}
        destructive
        onConfirm={() => {
          if (!disabling) return;
          disable.mutate(disabling.id, {
            onSuccess: () =>
              toast.success(t('admin.guestWifi.spots.disabledToast', 'Spot disabled')),
          });
          setDisabling(null);
        }}
      />
    </div>
  );
}
