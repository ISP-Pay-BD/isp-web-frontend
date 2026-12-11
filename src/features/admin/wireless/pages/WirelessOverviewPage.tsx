'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowDownUp,
  MapPin,
  Pencil,
  Plus,
  RadioTower,
  RefreshCw,
  Send,
  Smartphone,
  Trash2,
  Wifi,
} from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { RadiusStat } from '@/features/admin/radius/components/RadiusStat';
import { when } from '@/features/admin/radius/types';
import { WirelessNav } from '../components/WirelessNav';
import { SiteFormDialog } from '../components/SiteFormDialog';
import {
  useApplySite,
  useDeleteSite,
  usePollSite,
  useWirelessOverview,
  useWirelessSites,
} from '../hooks/useWireless';
import type { WirelessSite } from '../types';
import { Can } from '@/components/shared';
import { useCan } from '@/lib/permissions';

function applyBadge(status: string, t: ReturnType<typeof useLocale>['t']) {
  switch (status) {
    case 'pending':
      return {
        label: t('admin.wireless.apply.pending', 'Changes not sent'),
        tone: 'warning' as const,
      };
    case 'queued':
      return { label: t('admin.wireless.apply.queued', 'Sending…'), tone: 'info' as const };
    case 'applied':
      return { label: t('admin.wireless.apply.applied', 'In sync'), tone: 'success' as const };
    case 'failed':
      return {
        label: t('admin.wireless.apply.failed', 'Last send failed'),
        tone: 'danger' as const,
      };
    default:
      return {
        label: t('admin.wireless.apply.idle', 'Nothing sent yet'),
        tone: 'neutral' as const,
      };
  }
}

function SiteCard({
  site,
  onEdit,
  onDelete,
}: {
  site: WirelessSite;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useLocale();
  const poll = usePollSite();
  const apply = useApplySite();
  const badge = applyBadge(site.applyStatus, t);
  const down = site.apTotal - site.apUp;
  return (
    <div className="border-border/60 bg-card/60 flex flex-col gap-4 rounded-xl border p-5 shadow-sm backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-foreground truncate text-sm font-semibold">{site.name}</p>
          <p className="text-muted-foreground truncate text-xs">
            {site.controllerName ?? t('admin.wireless.sites.noController', 'Not linked yet')}
            {' · '}
            {site.controllerKind === 'capsman_v6' ? 'ROS 6' : 'ROS 7'}
          </p>
          {site.address ? (
            <p className="text-muted-foreground mt-0.5 flex items-center gap-1 truncate text-xs">
              <MapPin className="h-3 w-3 shrink-0" />
              {site.address}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {site.status === 'paused' ? (
            <Badge variant="outline" tone="neutral">
              {t('admin.wireless.sites.paused', 'Paused')}
            </Badge>
          ) : null}
          <Badge variant="outline" tone={badge.tone}>
            {badge.label}
          </Badge>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border px-2 py-2">
          <dt className="text-muted-foreground text-xs">
            {t('admin.wireless.sites.aps', 'APs up')}
          </dt>
          <dd className="text-foreground mt-0.5 text-lg font-bold tabular-nums">
            {site.apUp}/{site.apTotal}
          </dd>
        </div>
        <div className="rounded-lg border px-2 py-2">
          <dt className="text-muted-foreground text-xs">
            {t('admin.wireless.sites.down', 'Down')}
          </dt>
          <dd
            className={
              down > 0
                ? 'mt-0.5 text-lg font-bold text-rose-600 tabular-nums dark:text-rose-400'
                : 'text-foreground mt-0.5 text-lg font-bold tabular-nums'
            }
          >
            {down}
          </dd>
        </div>
        <div className="rounded-lg border px-2 py-2">
          <dt className="text-muted-foreground text-xs">
            {t('admin.wireless.sites.clients', 'Clients')}
          </dt>
          <dd className="text-foreground mt-0.5 text-lg font-bold tabular-nums">
            {formatCount(site.clients)}
          </dd>
        </div>
      </dl>

      <div className="text-muted-foreground space-y-0.5 text-xs">
        <p>
          {t('admin.wireless.sites.lastPoll', 'Last check: {at}', { at: when(site.lastPolledAt) })}
        </p>
        {site.lastPollError ? (
          <p className="text-destructive break-words">{site.lastPollError}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Can code="Wireless.Manage">
          <Button
            variant="outline"
            size="sm"
            disabled={!site.controllerRouterId || poll.isPending}
            onClick={() =>
              poll.mutate(site.id, {
                onSuccess: (r) =>
                  r.error
                    ? toast.error(r.error)
                    : toast.success(
                        t(
                          'admin.wireless.sites.polled',
                          '{aps} APs, {clients} clients, {found} new',
                          {
                            aps: r.apsSeen,
                            clients: r.clients,
                            found: r.apsDiscovered,
                          },
                        ),
                      ),
              })
            }
          >
            <RefreshCw
              className={poll.isPending ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'}
            />
            {t('admin.wireless.sites.pollNow', 'Check now')}
          </Button>
        </Can>
        <Can code="Wireless.Manage">
          <Button
            variant={
              site.applyStatus === 'pending' || site.applyStatus === 'failed' ? 'default' : 'outline'
            }
            size="sm"
            disabled={!site.controllerRouterId || apply.isPending || site.applyStatus === 'queued'}
            onClick={() =>
              apply.mutate(site.id, {
                onSuccess: () =>
                  toast.success(
                    t('admin.wireless.sites.applyQueued', 'Sending SSIDs to the controller'),
                  ),
              })
            }
          >
            <Send className="mr-1.5 h-4 w-4" />
            {t('admin.wireless.sites.apply', 'Apply')}
          </Button>
        </Can>
        <Can code="Wireless.Manage">
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil className="mr-1.5 h-4 w-4" />
            {t('common.edit', 'Edit')}
          </Button>
        </Can>
        <Can code="Wireless.Manage">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('admin.wireless.sites.delete', 'Delete site')}
            onClick={onDelete}
          >
            <Trash2 className="text-destructive h-4 w-4" />
          </Button>
        </Can>
      </div>
    </div>
  );
}

export function WirelessOverviewPage() {
  const can = useCan();
  const { t } = useLocale();
  const overview = useWirelessOverview();
  const sites = useWirelessSites();
  const remove = useDeleteSite();
  const [editing, setEditing] = useState<WirelessSite | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<WirelessSite | null>(null);
  const o = overview.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.title', 'Wireless')}
        subtitle={t(
          'admin.wireless.subtitle',
          'Every access point, SSID and Wi-Fi client across your sites, run through MikroTik CAPsMAN.',
        )}
        breadcrumb={[{ label: 'Dashboard', url: '/admin/dashboard' }, { label: 'Wireless' }]}
        actions={
          <Can code="Wireless.Manage">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.wireless.sites.add', 'Add site')}
            </Button>
          </Can>
        }
      />
      <WirelessNav />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <RadiusStat
          label={t('admin.wireless.kpi.aps', 'Access points up')}
          value={o ? `${o.apsUp}/${o.apsTotal}` : '—'}
          hint={
            o && o.apsDown ? t('admin.wireless.kpi.down', '{n} down', { n: o.apsDown }) : undefined
          }
          icon={RadioTower}
          tone={o && o.apsDown ? 'text-rose-500' : 'text-primary'}
        />
        <RadiusStat
          label={t('admin.wireless.kpi.clients', 'Clients now')}
          value={o ? formatCount(o.clientsNow) : '—'}
          hint={
            o
              ? t('admin.wireless.kpi.unique', '{n} different today', {
                  n: formatCount(o.uniqueClientsToday),
                })
              : undefined
          }
          icon={Smartphone}
        />
        <RadiusStat
          label={t('admin.wireless.kpi.traffic', 'Traffic today')}
          value={o ? formatBytes(o.bytesToday) : '—'}
          icon={ArrowDownUp}
        />
        <RadiusStat
          label={t('admin.wireless.kpi.alerts', 'Open alerts')}
          value={o ? formatCount(o.openAlerts) : '—'}
          hint={
            o
              ? t('admin.wireless.kpi.guest', '{n} guest SSIDs on', { n: o.guestSsidsOn })
              : undefined
          }
          icon={o && o.openAlerts ? AlertTriangle : Wifi}
          tone={o && o.openAlerts ? 'text-amber-500' : 'text-primary'}
        />
      </div>

      {sites.isLoading ? (
        <PageSkeleton variant="cards" />
      ) : sites.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={sites.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => sites.refetch()}
        />
      ) : !sites.data?.length ? (
        <EmptyState
          title={t('admin.wireless.sites.empty', 'No sites yet')}
          description={t(
            'admin.wireless.sites.emptyDesc',
            'Add a site, link the MikroTik router that runs CAPsMAN, and its access points show up within a minute.',
          )}
          actionLabel={can('Wireless.Manage') ? t('admin.wireless.sites.add', 'Add site') : undefined}
          onAction={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sites.data.map((s) => (
            <SiteCard
              key={s.id}
              site={s}
              onEdit={() => {
                setEditing(s);
                setFormOpen(true);
              }}
              onDelete={() => setDeleting(s)}
            />
          ))}
        </div>
      )}

      <SiteFormDialog open={formOpen} onOpenChange={setFormOpen} site={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.wireless.sites.deleteTitle', 'Delete this site?')}
        description={t(
          'admin.wireless.sites.deleteDesc',
          '{name} and its APs, SSIDs, usage history and alerts are removed here. The controller keeps running as it is.',
          { name: deleting?.name ?? '' },
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.wireless.sites.deleted', 'Site removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
