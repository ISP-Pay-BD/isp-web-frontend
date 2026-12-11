'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Gauge, Power, Radio, RefreshCw, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import {
  useClearSpeed,
  useCustomerRadius,
  useDisconnectCustomer,
  useRadiusSettings,
  useSyncCustomer,
} from '../hooks/useRadius';
import { formatDuration, sessionSeconds, when, type CoaResult } from '../types';
import { SpeedDialog } from './SpeedDialog';
import { coaResultText } from './coa-text';
import { Can, useCan } from '@/lib/permissions';

/**
 * Customer page card: what FreeRADIUS holds for this customer, who is online,
 * and the AAA actions (resync, disconnect, speed change). Hidden while RADIUS
 * is off or the viewer has no RADIUS permission.
 */
export function CustomerRadiusCard({
  customerId,
  customerName,
}: {
  customerId: string;
  customerName: string;
}) {
  const { t } = useLocale();
  const canView = useCan()('Radius.View');
  const settings = useRadiusSettings(canView);
  const enabled = canView && settings.data?.enabled === true;
  const view = useCustomerRadius(customerId, enabled);
  const sync = useSyncCustomer();
  const disconnect = useDisconnectCustomer();
  const clearSpeed = useClearSpeed();
  const [speedOpen, setSpeedOpen] = useState(false);

  if (!enabled) return null;

  const toastCoa = (res: CoaResult) => {
    const text = coaResultText(res, t);
    if (res.result === 'ack' || res.result === 'no_session') toast.success(text);
    else toast.warning(text);
  };

  const d = view.data;
  const rate = d?.reply.find((a) => a.attribute === 'Mikrotik-Rate-Limit')?.value;
  const rejected = d?.check.some((a) => a.attribute === 'Auth-Type' && a.value === 'Reject');
  const pool = d?.reply.find((a) => a.attribute === 'Framed-Pool')?.value;
  const state = !d?.username
    ? { label: t('admin.radius.customer.notSynced', 'Not in RADIUS'), tone: 'neutral' as const }
    : rejected
      ? {
          label: t('admin.radius.customer.blocked', 'Login refused (expired)'),
          tone: 'danger' as const,
        }
      : pool
        ? { label: t('admin.radius.customer.payPool', 'On the pay pool'), tone: 'warning' as const }
        : { label: t('admin.radius.customer.allowed', 'Login allowed'), tone: 'success' as const };

  return (
    <div className="border-border/60 bg-card/60 rounded-xl border p-5 shadow-sm backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 border-primary/20 text-primary flex h-8 w-8 items-center justify-center rounded-lg border">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-foreground text-sm font-semibold">
              {t('admin.radius.customer.title', 'RADIUS')}
            </h3>
            <p className="text-muted-foreground font-mono text-xs">{d?.username ?? '—'}</p>
          </div>
        </div>
        {view.isLoading ? null : (
          <Badge variant="outline" tone={state.tone}>
            {state.label}
          </Badge>
        )}
      </div>

      {view.isLoading ? (
        <Skeleton className="mt-4 h-24 w-full" />
      ) : view.isError ? (
        <p className="text-destructive mt-4 text-xs">{view.error.message}</p>
      ) : d ? (
        <div className="mt-4 space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-muted-foreground">
                {t('admin.radius.customer.speed', 'Speed (up/down)')}
              </dt>
              <dd className="text-foreground mt-0.5 font-mono font-semibold">{rate ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {t('admin.radius.customer.groups', 'Package group')}
              </dt>
              <dd className="text-foreground mt-0.5 font-mono">{d.groups.join(', ') || '—'}</dd>
            </div>
          </dl>

          {d.speedOverride ? (
            <div className="border-primary/30 bg-primary/5 flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs">
              <div>
                <p className="text-foreground font-medium">
                  {t('admin.radius.customer.override', 'Temporary speed {rate}', {
                    rate: d.speedOverride.rateLimit,
                  })}
                </p>
                <p className="text-muted-foreground">
                  {d.speedOverride.endsAt
                    ? t('admin.radius.customer.until', 'Until {at}', {
                        at: when(d.speedOverride.endsAt),
                      })
                    : t('admin.radius.customer.untilChanged', 'Until changed')}
                  {d.speedOverride.reason ? ` · ${d.speedOverride.reason}` : ''}
                </p>
              </div>
              <Can code="Radius.ChangeSpeed">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={clearSpeed.isPending}
                  onClick={() => clearSpeed.mutate(customerId, { onSuccess: toastCoa })}
                >
                  <Undo2 className="mr-1 h-3.5 w-3.5" />
                  {t('admin.radius.customer.restore', 'Back to package')}
                </Button>
              </Can>
            </div>
          ) : null}

          <div>
            <p className="text-muted-foreground mb-2 text-xs font-medium">
              {d.online.length
                ? t('admin.radius.customer.onlineNow', 'Online now ({n})', { n: d.online.length })
                : t('admin.radius.customer.offline', 'Offline')}
            </p>
            <ul className="space-y-1.5">
              {(d.online.length ? d.online : d.recent.slice(0, 3)).map((s) => (
                <li
                  key={s.radacctid}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-lg border px-3 py-2 font-mono text-xs',
                    s.acctstoptime ? 'border-border/60' : 'border-emerald-500/30 bg-emerald-500/5',
                  )}
                >
                  <span>{s.framedipaddress || '—'}</span>
                  <span className="text-muted-foreground">{s.callingstationid || '—'}</span>
                  <span>{formatDuration(sessionSeconds(s))}</span>
                  <span className="text-muted-foreground">
                    {formatBytes((s.acctoutputoctets ?? 0) + (s.acctinputoctets ?? 0))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            <Can code="Radius.ChangeSpeed">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSpeedOpen(true)}
                disabled={!d.username}
              >
                <Gauge className="mr-1.5 h-4 w-4" />
                {t('admin.radius.customer.changeSpeed', 'Change speed')}
              </Button>
            </Can>
            <Can code="Radius.Disconnect">
              <Button
                variant="outline"
                size="sm"
                disabled={!d.online.length || disconnect.isPending}
                onClick={() => disconnect.mutate(customerId, { onSuccess: toastCoa })}
              >
                <Power className="text-destructive mr-1.5 h-4 w-4" />
                {t('admin.radius.customer.disconnect', 'Disconnect')}
              </Button>
            </Can>
            <Can code="Radius.Settings">
              <Button
                variant="ghost"
                size="sm"
                disabled={sync.isPending}
                onClick={() =>
                  sync.mutate(customerId, {
                    onSuccess: (r) =>
                      r.outcome === 'no_password'
                        ? toast.warning(
                            t(
                              'admin.radius.customer.noPassword',
                              'This customer has no PPPoE password to sync.',
                            ),
                          )
                        : toast.success(t('admin.radius.customer.synced', 'RADIUS updated')),
                  })
                }
              >
                <RefreshCw className={cn('mr-1.5 h-4 w-4', sync.isPending && 'animate-spin')} />
                {t('admin.radius.customer.resync', 'Resync')}
              </Button>
            </Can>
          </div>
        </div>
      ) : null}

      <SpeedDialog
        open={speedOpen}
        onOpenChange={setSpeedOpen}
        customerId={customerId}
        customerName={customerName}
      />
    </div>
  );
}
