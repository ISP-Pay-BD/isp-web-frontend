'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Globe, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Can } from '@/lib/permissions';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { domainApi } from '../api/domain.api';

/** The ISP's own domain: assign it, give the customer the DNS records, activate. */
export function CustomDomainCard({ tenantId }: { tenantId: string }) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const key = ['platform', 'tenants', tenantId, 'domain'];
  const { data, error, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => domainApi.get(tenantId, signal),
  });
  // `null` = untouched, show the saved value.
  const [draft, setDraft] = useState<string | null>(null);
  const saved = data?.domain ?? '';
  const value = draft ?? saved;
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const save = useMutation({
    mutationFn: (domain: string | null) => domainApi.set(tenantId, domain),
    onSuccess: async () => {
      await refresh();
      setDraft(null);
      toast.success(t('platform.tenants.domain.saved', 'Domain saved'));
    },
    onError: (err) => handleApiError(err),
  });
  const check = useMutation({
    mutationFn: () => domainApi.check(tenantId),
    onSettled: refresh,
    onError: (err) => handleApiError(err),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = value.trim();
    if (
      saved &&
      next !== saved &&
      !window.confirm(t('platform.tenants.domain.confirmChange', '{domain} will stop working at once. Continue?', { domain: saved }))
    ) {
      return;
    }
    save.mutate(next || null);
  };

  const copy = (text: string) => {
    void navigator.clipboard?.writeText(text);
    toast.success(t('platform.tenants.domain.copied', 'Copied'));
  };

  const status = {
    active: t('platform.tenants.domain.statusActive', 'Live'),
    verified: t('platform.tenants.domain.statusVerified', 'Verified, certificate needed'),
    failed: t('platform.tenants.domain.statusFailed', 'Failed'),
    pending: t('platform.tenants.domain.statusPending', 'Waiting for DNS'),
  };

  return (
    <Card className="border-border/60" interactive={false}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <Globe className="h-4 w-4" /> {t('platform.tenants.domain.title', 'Custom domain')}
        </CardTitle>
        {data?.status ? <Badge variant="outline">{status[data.status]}</Badge> : null}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {error ? (
          <div className="flex items-center gap-3">
            <p className="text-destructive">{error.message}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              {t('admin.customers.list.retry', 'Retry')}
            </Button>
          </div>
        ) : null}

        <Can code="Platform.Tenants.Edit">
          <form onSubmit={submit} className="space-y-2">
            <Label htmlFor="custom-domain">{t('platform.tenants.domain.label', "The ISP's own domain")}</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="custom-domain"
                value={value}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="example.com"
                inputMode="url"
                autoComplete="off"
                className="max-w-sm font-mono"
              />
              <Button type="submit" size="sm" disabled={!data || save.isPending || value.trim() === saved}>
                {t('platform.tenants.domain.save', 'Save')}
              </Button>
              {saved ? (
                <Button type="button" variant="outline" size="sm" disabled={check.isPending} onClick={() => check.mutate()}>
                  <RefreshCw className={`mr-1.5 h-4 w-4 ${check.isPending ? 'animate-spin' : ''}`} />
                  {t('platform.tenants.domain.check', 'Check & Activate')}
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {t('platform.tenants.domain.hint', 'Leave empty and save to remove. The subdomain keeps working.')}
            </p>
          </form>
        </Can>

        {data?.message ? <p className="rounded-lg bg-muted/50 p-3 text-xs">{data.message}</p> : null}

        {data?.records.length ? (
          <div className="space-y-2">
            <p>{t('platform.tenants.domain.records', 'Send the customer these DNS records (Cloudflare: DNS only):')}</p>
            <ul className="space-y-2">
              {data.records.map((r) => (
                <li key={`${r.type}-${r.name}`} className="rounded-lg border border-border/40 p-3 font-mono text-xs">
                  <div className="break-all">
                    <span className="font-semibold">{r.type}</span> {r.name}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="break-all text-muted-foreground">{r.value}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={t('platform.tenants.domain.copy', 'Copy {name}', { name: r.name })}
                      onClick={() => copy(r.value)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
