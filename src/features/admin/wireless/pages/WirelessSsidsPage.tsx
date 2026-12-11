'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Clock, Lock, LockOpen, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useLocale } from '@/i18n/locale-context';
import { WirelessNav } from '../components/WirelessNav';
import { SiteSelect } from '../components/SiteSelect';
import { SsidFormDialog } from '../components/SsidFormDialog';
import { useDeleteSsid, useSsids, useToggleSsid, useWirelessSites } from '../hooks/useWireless';
import { hhmm, ssidState, type Ssid } from '../types';
import { Can } from '@/components/shared';
import { useCan } from '@/lib/permissions';

export function WirelessSsidsPage() {
  const can = useCan();
  const { t } = useLocale();
  const [siteId, setSiteId] = useState<number | undefined>();
  const ssids = useSsids(siteId);
  const sites = useWirelessSites();
  const toggle = useToggleSsid();
  const remove = useDeleteSsid();
  const [editing, setEditing] = useState<Ssid | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Ssid | null>(null);

  const siteName = useMemo(() => {
    const m = new Map<number, string>();
    (sites.data ?? []).forEach((s) => m.set(s.id, s.name));
    return m;
  }, [sites.data]);

  const stateLabel = (s: Ssid) => {
    const st = ssidState(s);
    if (st === 'live')
      return { label: t('admin.wireless.ssids.live', 'Broadcasting'), tone: 'success' as const };
    if (st === 'off')
      return { label: t('admin.wireless.ssids.off', 'Off on the APs'), tone: 'neutral' as const };
    return { label: t('admin.wireless.ssids.notSent', 'Not sent yet'), tone: 'warning' as const };
  };

  const list = ssids.data ?? [];
  const guests = list.filter((s) => s.isGuest);
  const others = list.filter((s) => !s.isGuest);

  const card = (s: Ssid) => {
    const st = stateLabel(s);
    return (
      <div
        key={s.id}
        className="border-border/60 bg-card/60 flex flex-col gap-3 rounded-xl border p-4 shadow-sm backdrop-blur-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-foreground flex items-center gap-1.5 truncate text-sm font-semibold">
              {s.security === 'open' ? (
                <LockOpen className="h-4 w-4 shrink-0 text-amber-500" />
              ) : (
                <Lock className="h-4 w-4 shrink-0 text-emerald-500" />
              )}
              {s.ssid}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              {siteName.get(s.siteId) ?? `#${s.siteId}`}
            </p>
          </div>
          <Switch
            aria-label={t('admin.wireless.ssids.toggle', 'Turn {name} on or off', { name: s.ssid })}
            checked={s.enabled}
            disabled={toggle.isPending || !can('Wireless.Manage')}
            onCheckedChange={(on) =>
              toggle.mutate(
                { id: s.id, enabled: Boolean(on) },
                {
                  onSuccess: () =>
                    toast.success(
                      on
                        ? t('admin.wireless.ssids.turningOn', '{name} is turning on', {
                            name: s.ssid,
                          })
                        : t('admin.wireless.ssids.turningOff', '{name} is turning off', {
                            name: s.ssid,
                          }),
                    ),
                },
              )
            }
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" tone={st.tone}>
            {st.label}
          </Badge>
          {s.isGuest ? (
            <Badge variant="outline" tone="info">
              <Users className="mr-1 h-3 w-3" />
              {t('admin.wireless.ssids.guestBadge', 'Guest')}
            </Badge>
          ) : null}
          {s.vlanId ? (
            <Badge variant="outline" tone="neutral">
              VLAN {s.vlanId}
            </Badge>
          ) : null}
          {s.scheduleEnabled ? (
            <Badge variant="outline" tone="neutral">
              <Clock className="mr-1 h-3 w-3" />
              {hhmm(s.scheduleFrom)}–{hhmm(s.scheduleTo)}
            </Badge>
          ) : null}
          {s.rateLimit ? (
            <Badge variant="outline" tone="neutral">
              {s.rateLimit}
            </Badge>
          ) : null}
        </div>
        <div className="flex gap-1">
          <Can code="Wireless.Manage">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(s);
                setFormOpen(true);
              }}
            >
              <Pencil className="mr-1.5 h-4 w-4" />
              {t('common.edit', 'Edit')}
            </Button>
          </Can>
          <Can code="Wireless.Manage">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('common.delete', 'Delete')}
              onClick={() => setDeleting(s)}
            >
              <Trash2 className="text-destructive h-4 w-4" />
            </Button>
          </Can>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.wireless.ssids.title', 'SSIDs & guest Wi-Fi')}
        subtitle={t(
          'admin.wireless.ssids.subtitle',
          'Networks your APs broadcast. Guest switches take effect at once; other edits go out when you press Apply on the site.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Wireless', url: '/admin/wireless' },
          { label: 'SSIDs' },
        ]}
        actions={
          <div className="flex gap-2">
            <SiteSelect value={siteId} onChange={setSiteId} />
            <Can code="Wireless.Manage">
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                {t('admin.wireless.ssids.add', 'Add SSID')}
              </Button>
            </Can>
          </div>
        }
      />
      <WirelessNav />
      {ssids.isLoading ? (
        <PageSkeleton variant="cards" />
      ) : ssids.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.wireless.loadFailed', 'Could not load wireless')}
          description={ssids.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => ssids.refetch()}
        />
      ) : !list.length ? (
        <EmptyState
          title={t('admin.wireless.ssids.empty', 'No SSIDs yet')}
          description={t(
            'admin.wireless.ssids.emptyDesc',
            'Add your staff network and a guest network, then press Apply on the site.',
          )}
        />
      ) : (
        <>
          {guests.length ? (
            <section className="space-y-3">
              <h2 className="text-foreground text-sm font-semibold">
                {t('admin.wireless.ssids.guestTitle', 'Guest Wi-Fi')}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{guests.map(card)}</div>
            </section>
          ) : null}
          {others.length ? (
            <section className="space-y-3">
              <h2 className="text-foreground text-sm font-semibold">
                {t('admin.wireless.ssids.mainTitle', 'Networks')}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{others.map(card)}</div>
            </section>
          ) : null}
        </>
      )}
      <SsidFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        ssid={editing}
        defaultSiteId={siteId}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.wireless.ssids.deleteTitle', 'Delete this SSID?')}
        description={t(
          'admin.wireless.ssids.deleteDesc',
          '{name} stops broadcasting after you press Apply on the site.',
          { name: deleting?.ssid ?? '' },
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.wireless.ssids.deleted', 'SSID removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
