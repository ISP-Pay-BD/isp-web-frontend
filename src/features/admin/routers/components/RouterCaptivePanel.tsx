'use client';

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Ban, RefreshCw, ShieldCheck, ShieldOff, Unlock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslations } from '@/i18n/locale-context';
import {
  type CaptiveActionResult,
  useCaptiveBlock,
  useCaptiveSettings,
  useCaptiveStatus,
  useCaptiveUnblock,
  useRouterJob,
  useSaveCaptiveSettings,
} from '../hooks/useRouterCaptive';
import { useSetupRadius } from '../hooks/useRouterMutations';
import { type CaptiveForm, captiveSettingsSchema, isIpv4 } from '../schemas/captive.schema';
import { Can } from '@/components/shared';

type T = ReturnType<typeof useTranslations>;

function report(t: T, res: CaptiveActionResult | undefined) {
  if (!res) return;
  if (res.status === 'success') toast.success(res.message);
  else toast.error(res.message || t('admin.routers.captive.failed', 'The router refused the request'));
}

/** Router page panel: captive portal install/remove, live expired list, per-router overrides, RADIUS. */
export function RouterCaptivePanel({ routerId }: { routerId: string }) {
  const t = useTranslations();
  const [liveOn, setLiveOn] = useState(false);
  const [blockIp, setBlockIp] = useState('');
  const status = useCaptiveStatus(routerId, liveOn);
  const settings = useCaptiveSettings(routerId);
  const save = useSaveCaptiveSettings(routerId);
  const block = useCaptiveBlock(routerId);
  const unblock = useCaptiveUnblock(routerId);
  const setup = useRouterJob(routerId, 'setup-expired-profile');
  const reset = useRouterJob(routerId, 'reset-expired-profile');
  const radiusOff = useRouterJob(routerId, 'disable-radius');
  const radiusOn = useSetupRadius();

  const form = useForm<CaptiveForm>({
    resolver: zodResolver(captiveSettingsSchema),
    defaultValues: {
      captive_portal_enabled: 'inherit',
      captive_portal_url: '',
      captive_portal_proxy_port: null,
      captive_portal_allowed_domains: '',
      captive_portal_dns_ip: '',
    },
  });

  useEffect(() => {
    const o = settings.data?.override;
    if (!o) return;
    form.reset({
      captive_portal_enabled:
        o.captive_portal_enabled === 'yes' || o.captive_portal_enabled === 'no' ? o.captive_portal_enabled : 'inherit',
      captive_portal_url: o.captive_portal_url ?? '',
      captive_portal_proxy_port: o.captive_portal_proxy_port,
      captive_portal_allowed_domains: o.captive_portal_allowed_domains ?? '',
      captive_portal_dns_ip: o.captive_portal_dns_ip ?? '',
    });
  }, [settings.data, form]);

  const onSave = form.handleSubmit(async (values) => {
    await save.mutateAsync(values);
    toast.success(t('admin.routers.captive.saved', 'Captive portal settings saved'));
  });

  const queued = (msg: string) => () => toast.success(msg);
  const live = status.data;
  const effective = settings.data?.effective;
  const err = form.formState.errors;

  return (
    <Card className="border-border/60 rounded-xl">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-sm">{t('admin.routers.captive.title', 'Captive portal & RADIUS')}</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Can code="Routers.Control">
            <Button
              size="sm"
              variant="outline"
              disabled={setup.isPending}
              onClick={() =>
                setup.mutate(undefined, {
                  onSuccess: queued(t('admin.routers.captive.setupQueued', 'Captive portal setup queued')),
                })
              }
            >
              <ShieldCheck className="mr-1.5 h-4 w-4" />
              {t('admin.routers.captive.setup', 'Install captive portal')}
            </Button>
          </Can>
          <Can code="Routers.Control">
            <Button
              size="sm"
              variant="outline"
              disabled={reset.isPending}
              onClick={() =>
                reset.mutate(undefined, {
                  onSuccess: queued(t('admin.routers.captive.resetQueued', 'Captive portal removal queued')),
                })
              }
            >
              <ShieldOff className="mr-1.5 h-4 w-4" />
              {t('admin.routers.captive.reset', 'Remove captive portal')}
            </Button>
          </Can>
          <Can code="Routers.Control">
            <Button
              size="sm"
              variant="outline"
              disabled={radiusOn.isPending}
              onClick={() =>
                radiusOn.mutate(routerId, {
                  onSuccess: queued(t('admin.routers.captive.radiusOnQueued', 'RADIUS setup queued')),
                })
              }
            >
              {t('admin.routers.captive.radiusOn', 'Enable RADIUS')}
            </Button>
          </Can>
          <Can code="Routers.Control">
            <Button
              size="sm"
              variant="outline"
              disabled={radiusOff.isPending}
              onClick={() =>
                radiusOff.mutate(undefined, {
                  onSuccess: queued(t('admin.routers.captive.radiusOffQueued', 'RADIUS disable queued')),
                })
              }
            >
              {t('admin.routers.captive.radiusOff', 'Disable RADIUS')}
            </Button>
          </Can>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 text-sm">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{t('admin.routers.captive.liveTitle', 'Live status')}</p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => (liveOn ? status.refetch() : setLiveOn(true))}
              disabled={status.isFetching}
            >
              <RefreshCw className={status.isFetching ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
              {t('admin.routers.captive.check', 'Check router')}
            </Button>
          </div>
          {live?.status === 'error' ? (
            <p className="text-destructive">{live.message}</p>
          ) : live ? (
            <>
              <div className="flex flex-wrap gap-2">
                <Badge variant={live.proxy_enabled ? 'default' : 'outline'}>
                  {t('admin.routers.captive.proxy', 'Web proxy: {port}', { port: String(live.proxy_port ?? '—') })}
                </Badge>
                <Badge variant={live.proxy_rule_active ? 'default' : 'outline'}>
                  {t('admin.routers.captive.redirect', 'Redirect rule')}
                </Badge>
                <Badge variant={live.nat_active ? 'default' : 'outline'}>
                  {t('admin.routers.captive.nat', 'NAT rules')}
                </Badge>
                <Badge variant="outline">
                  {t('admin.routers.captive.dns', 'DNS entries: {n}', { n: String(live.dns_count ?? 0) })}
                </Badge>
              </div>
              <div className="space-y-1.5">
                <p className="text-muted-foreground text-xs">
                  {t('admin.routers.captive.expired', 'Blocked clients ({n})', { n: String(live.expired_count ?? 0) })}
                </p>
                {(live.expired_clients ?? []).map((c) => (
                  <div
                    key={c.id}
                    className="border-border/40 flex items-center justify-between gap-3 border-b pb-1.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs">{c.address}</p>
                      <p className="text-muted-foreground truncate text-xs">{c.comment}</p>
                    </div>
                    <Can code="Routers.Control">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={unblock.isPending}
                        onClick={() =>
                          unblock.mutate({ id: c.id, address: c.address }, { onSuccess: (r) => report(t, r) })
                        }
                      >
                        <Unlock className="mr-1.5 h-4 w-4" />
                        {t('admin.routers.captive.unblock', 'Unblock')}
                      </Button>
                    </Can>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              {t('admin.routers.captive.liveHint', 'Read the redirect rules and blocked clients from the router.')}
            </p>
          )}
          <Can code="Routers.Control">
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const ip = blockIp.trim();
                if (!isIpv4(ip)) {
                  toast.error(t('admin.routers.captive.ipInvalid', 'Enter an IPv4 address'));
                  return;
                }
                block.mutate(
                  { address: ip, comment: 'Manual block from Router Details' },
                  {
                    onSuccess: (r) => {
                      report(t, r);
                      if (r.status === 'success') setBlockIp('');
                    },
                  },
                );
              }}
            >
              <div className="space-y-1">
                <Label htmlFor="captive-block-ip">{t('admin.routers.captive.blockIp', 'Block an IP')}</Label>
                <Input
                  id="captive-block-ip"
                  value={blockIp}
                  onChange={(e) => setBlockIp(e.target.value)}
                  placeholder="10.0.0.25"
                  className="w-48"
                />
              </div>
              <Button type="submit" size="sm" variant="outline" disabled={block.isPending}>
                <Ban className="mr-1.5 h-4 w-4" />
                {t('admin.routers.captive.block', 'Block')}
              </Button>
            </form>
          </Can>
        </section>

        <form className="space-y-3" onSubmit={onSave}>
          <p className="font-medium">{t('admin.routers.captive.overrideTitle', 'This router’s settings')}</p>
          <p className="text-muted-foreground text-xs">
            {t('admin.routers.captive.overrideHint', 'Leave a field empty to use the default from Settings.')}
            {effective
              ? ` ${t('admin.routers.captive.effective', 'In effect: {url}, port {port}.', {
                  url: effective.captive_portal_url,
                  port: String(effective.captive_portal_proxy_port),
                })}`
              : ''}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>{t('admin.routers.captive.mode', 'Captive mode on expiry')}</Label>
              <Controller
                control={form.control}
                name="captive_portal_enabled"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inherit">{t('admin.routers.captive.inherit', 'Use default')}</SelectItem>
                      <SelectItem value="yes">{t('admin.routers.captive.on', 'Redirect to portal')}</SelectItem>
                      <SelectItem value="no">{t('admin.routers.captive.off', 'Disconnect')}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="captive-url">{t('admin.routers.captive.url', 'Portal URL')}</Label>
              <Input id="captive-url" {...form.register('captive_portal_url')} placeholder="https://…/captive-portal" />
              {err.captive_portal_url ? <p className="text-destructive text-xs">{err.captive_portal_url.message}</p> : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="captive-port">{t('admin.routers.captive.port', 'Web proxy port')}</Label>
              <Input
                id="captive-port"
                type="number"
                {...form.register('captive_portal_proxy_port', {
                  setValueAs: (v: string) => (v === '' || v === null ? null : Number(v)),
                })}
              />
              {err.captive_portal_proxy_port ? (
                <p className="text-destructive text-xs">{err.captive_portal_proxy_port.message}</p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Label htmlFor="captive-dns">{t('admin.routers.captive.dnsIp', 'Router DNS IP')}</Label>
              <Input id="captive-dns" {...form.register('captive_portal_dns_ip')} placeholder="172.50.50.1" />
              {err.captive_portal_dns_ip ? (
                <p className="text-destructive text-xs">{err.captive_portal_dns_ip.message}</p>
              ) : null}
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="captive-domains">
                {t('admin.routers.captive.domains', 'Allowed domains (comma separated)')}
              </Label>
              <Input id="captive-domains" {...form.register('captive_portal_allowed_domains')} />
            </div>
          </div>
          <Can code="Routers.Edit">
            <Button type="submit" size="sm" disabled={save.isPending}>
              {t('admin.routers.captive.save', 'Save')}
            </Button>
          </Can>
        </form>
      </CardContent>
    </Card>
  );
}
