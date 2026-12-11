'use client';

import type { Dispatch, SetStateAction } from 'react';
import {
  Activity,
  Radio,
  RefreshCw,
  Signal,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import { routerPanelUrl } from '@/features/admin/remote-access/types';
import type { CustomerDetail, CustomerOnu, CustomerSession, CustomerUsageDay } from '../../types';
import { Can } from '@/components/shared/Can';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useTranslations } from '@/i18n/locale-context';
import { dash, formatBw, type CustomerActions } from './detail-format';

interface PppoeAccountCardProps {
  customer: CustomerDetail;
  pppoe: CustomerDetail['pppoe'] | undefined;
  live: CustomerSession | null;
  connected: boolean;
  framedIp: string | undefined;
  callerMac: string | undefined;
  showPppoePassword: boolean;
  setShowPppoePassword: Dispatch<SetStateAction<boolean>>;
  actions: CustomerActions;
}

/** MikroTik PPPoE interface card (credentials, router, IP/MAC, session, enable switch). */
export function PppoeAccountCard({
  customer,
  pppoe,
  live,
  connected,
  framedIp,
  callerMac,
  showPppoePassword,
  setShowPppoePassword,
  actions,
}: PppoeAccountCardProps) {
  const routerUrl = routerPanelUrl(framedIp);
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <Radio className="text-primary h-4 w-4" />
            {t('admin.customers.detail.pppoeAccount', 'MikroTik PPPoE Account')}
          </CardTitle>
          <Can code="Customers.ChangeStatus">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">
                {connected
                  ? t('admin.customers.detail.enabled', 'Enabled')
                  : t('admin.customers.detail.disabled', 'Disabled')}
              </span>
              <Switch
                aria-label={
                  connected
                    ? t('admin.customers.detail.enabled', 'Enabled')
                    : t('admin.customers.detail.disabled', 'Disabled')
                }
                checked={connected}
                disabled={actions.setConnStatus.isPending}
                onCheckedChange={(on) =>
                  actions.setConnStatus.mutate({
                    id: customer.id,
                    status: on ? 'conn' : 'disconn',
                  })
                }
              />
            </div>
          </Can>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <span className="text-muted-foreground block text-xs">
              {t('admin.customers.detail.pppoeUsername', 'PPPoE Username')}
            </span>
            <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
              {dash(pppoe?.name)}
            </span>
          </div>

          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground block text-xs">
                {t('admin.customers.detail.pppoePassword', 'PPPoE Password')}
              </span>
              {pppoe?.password && (
                <button
                  type="button"
                  onClick={() => setShowPppoePassword(!showPppoePassword)}
                  aria-label={
                    showPppoePassword
                      ? t('admin.customers.detail.hidePassword', 'Hide password')
                      : t('admin.customers.detail.showPassword', 'Show password')
                  }
                  className="text-muted-foreground hover:text-foreground"
                >
                  {showPppoePassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </button>
              )}
            </div>
            <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
              {pppoe?.password ? (showPppoePassword ? pppoe.password : '••••••••') : '—'}
            </span>
          </div>

          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <span className="text-muted-foreground block text-xs">
              {t('admin.customers.detail.router', 'Router')}
            </span>
            <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
              {dash(customer.routerName)}
            </span>
          </div>

          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <span className="text-muted-foreground block text-xs">
              {t('admin.customers.detail.bandwidthProfile', 'Bandwidth Profile')}
            </span>
            <span className="text-primary mt-0.5 block truncate font-mono text-xs font-semibold">
              {dash(pppoe?.profile)}
            </span>
          </div>

          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <span className="text-muted-foreground block text-xs">
              {t('admin.customers.detail.framedIp', 'Framed IP Address')}
            </span>
            <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
              {dash(framedIp)}
            </span>
            {routerUrl ? (
              // The customer's own router, reachable from the ISP network.
              <a
                href={routerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary mt-1 inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                <ExternalLink className="h-3 w-3" aria-hidden />
                {t('admin.customers.detail.openRouter', 'Open Router')}
              </a>
            ) : null}
          </div>

          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
            <span className="text-muted-foreground block text-xs">
              {t('admin.customers.detail.callerMac', 'Caller MAC')}
            </span>
            <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
              {dash(callerMac)}
            </span>
          </div>
        </div>

        <div className="border-border/60 bg-muted/20 flex items-center justify-between rounded-lg border p-3 text-xs">
          <div>
            <span className="text-muted-foreground">
              {live
                ? t('admin.customers.detail.sessionUptime', 'Session Uptime: ')
                : t('admin.customers.detail.lastLoggedOut', 'Last logged out: ')}
            </span>
            <strong className="font-mono text-emerald-400">
              {live ? dash(live.uptime) : dash(pppoe?.lastLoggedOut)}
            </strong>
          </div>
          <Can code="Customers.Edit">
            <Button
              size="sm"
              variant="outline"
              disabled={actions.kick.isPending}
              onClick={() => actions.kick.mutate(customer.id)}
              className="h-7 border-amber-500/30 text-xs text-amber-400 hover:bg-amber-500/10"
            >
              <RefreshCw className="mr-1 h-3 w-3" />{' '}
              {t('admin.customers.detail.kickSession', 'Kick Session')}
            </Button>
          </Can>
        </div>
      </CardContent>
    </Card>
  );
}

/** OLT / ONU diagnostic card (rendered only with a synchronized ONU). */
export function OnuDiagnosticCard({ onu }: { onu: CustomerOnu }) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <Signal className="text-primary h-4 w-4" />
            {t('admin.customers.detail.onuDiag', 'OLT / ONU Diagnostic')}
          </CardTitle>
          <Badge variant="outline" className="border-border/60 text-xs capitalize">
            {dash(onu.status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          {(
            [
              ['oltName', t('admin.customers.detail.onuOltName', 'OLT Name'), onu.oltName],
              ['onuId', t('admin.customers.detail.onuId', 'ONU ID'), onu.onuId],
              ['rx', t('admin.customers.detail.onuRx', 'RX Optical Signal'), onu.rx],
              ['mac', t('admin.customers.detail.onuMac', 'ONU MAC'), onu.mac],
              ['reason', t('admin.customers.detail.onuReason', 'Reason'), onu.reason],
              ['lastSeen', t('admin.customers.detail.onuLastSeen', 'Last Seen'), onu.lastSeen],
            ] as const
          ).map(([key, label, value]) => (
            <div key={key} className="border-border/60 bg-muted/20 rounded-lg border p-2.5">
              <span className="text-muted-foreground block text-xs">{label}</span>
              <span className="text-foreground mt-0.5 block truncate font-mono text-xs font-semibold">
                {dash(value)}
              </span>
            </div>
          ))}
          {onu.description && (
            <div className="border-border/60 bg-muted/20 col-span-2 rounded-lg border p-2.5">
              <span className="text-muted-foreground block text-xs">
                {t('admin.customers.detail.ponDescription', 'PON Description')}
              </span>
              <span className="text-foreground mt-0.5 block text-xs font-medium">
                {onu.description}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface BandwidthHistoryCardProps {
  bandwidthUsage: CustomerUsageDay[];
  bwToday: { download: number; upload: number };
  totalBw: { download: number; upload: number };
}

/** Bandwidth usage history card (rendered only when there is usage). */
export function BandwidthHistoryCard({
  bandwidthUsage,
  bwToday,
  totalBw,
}: BandwidthHistoryCardProps) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <Activity className="text-primary h-4 w-4" />
            {t('admin.customers.detail.bwHistory', 'Bandwidth Usage History')}
          </CardTitle>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary font-mono text-xs"
          >
            {t('admin.customers.detail.bwTotalBadge', 'Total: {value}', {
              value: formatBw(totalBw.download + totalBw.upload),
            })}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5 text-center">
            <span className="text-muted-foreground text-xs font-semibold uppercase">
              {t('admin.customers.detail.latestDl', 'Latest DL')}
            </span>
            <div className="text-foreground mt-0.5 font-mono text-sm font-bold">
              {formatBw(bwToday.download)}
            </div>
          </div>
          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5 text-center">
            <span className="text-muted-foreground text-xs font-semibold uppercase">
              {t('admin.customers.detail.latestUl', 'Latest UL')}
            </span>
            <div className="text-foreground mt-0.5 font-mono text-sm font-bold">
              {formatBw(bwToday.upload)}
            </div>
          </div>
          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5 text-center">
            <span className="text-muted-foreground text-xs font-semibold uppercase">
              {t('admin.customers.detail.bwTotal', 'Total')}
            </span>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-400">
              {formatBw(totalBw.download + totalBw.upload)}
            </div>
          </div>
          <div className="border-border/60 bg-muted/20 rounded-lg border p-2.5 text-center">
            <span className="text-muted-foreground text-xs font-semibold uppercase">
              {t('admin.customers.detail.peakDay', 'Peak Day')}
            </span>
            <div className="text-primary mt-0.5 font-mono text-sm font-bold">
              {formatBw(Math.max(...bandwidthUsage.map((d) => d.downloadMb + d.uploadMb)))}
            </div>
          </div>
        </div>

        <div className="border-border/60 divide-border/40 max-h-56 divide-y overflow-hidden overflow-y-auto rounded-xl border">
          {[...bandwidthUsage].reverse().map((bw) => (
            <div
              key={bw.date}
              className="hover:bg-muted/20 flex items-center justify-between p-2.5 text-xs transition-colors"
            >
              <span className="text-foreground font-mono">{bw.date}</span>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1 font-mono text-emerald-400">
                  <ArrowDown className="h-3 w-3" /> {formatBw(bw.downloadMb)}
                </span>
                <span className="text-primary flex items-center gap-1 font-mono">
                  <ArrowUp className="h-3 w-3" /> {formatBw(bw.uploadMb)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
