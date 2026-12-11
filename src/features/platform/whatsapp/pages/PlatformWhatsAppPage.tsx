'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Info, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlatformPageHeader } from '@/features/platform/shared';
import { LoadErrorState } from '@/features/platform/shared/components/LoadErrorState';
import { useTranslations } from '@/i18n/locale-context';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useGlobalWaha, useSaveGlobalWaha } from '../hooks/use-platform-whatsapp';
import { Can } from '@/lib/permissions';

/**
 * L7-8: every `/platform/whatsapp/*` page used to render the tenant admin
 * screens, whose API (`/v1/reseller/whatsapp/*`) is tenant-scoped and answers
 * 403 to the platform owner. WhatsApp inbox, templates, campaigns, opt-ins and
 * logs belong to each ISP; the platform manages the shared WAHA server here.
 */
export function PlatformWhatsAppPage() {
  const t = useTranslations();
  const { data, isLoading, error, refetch } = useGlobalWaha();
  const save = useSaveGlobalWaha();
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    if (data) setBaseUrl(data.waha_base_url ?? '');
  }, [data]);

  const header = (
    <PlatformPageHeader
      title={t('platform.whatsapp.title', 'WhatsApp')}
      subtitle={t('platform.whatsapp.subtitle', 'Shared WAHA server used by ISPs that do not run their own')}
      breadcrumb={[
        { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
        { label: t('platform.whatsapp.crumb', 'WhatsApp') },
      ]}
    />
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        {header}
        <PageSkeleton variant="form" rows={2} />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="space-y-6">
        {header}
        <LoadErrorState
          error={error}
          title={t('platform.whatsapp.loadFailed', 'Failed to load WhatsApp settings')}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const url = baseUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error(t('platform.whatsapp.urlInvalid', 'Enter a URL that starts with http:// or https://'));
      return;
    }
    save.mutate(
      { waha_base_url: url, waha_api_key: apiKey.trim() || undefined },
      {
        onSuccess: () => {
          setApiKey('');
          toast.success(t('platform.whatsapp.saved', 'WAHA defaults saved'));
        },
        onError: (err) => handleApiError(err),
      },
    );
  };

  return (
    <div className="space-y-6">
      {header}

      <Card className="border-border/60">
        <CardContent className="text-muted-foreground flex gap-3 pt-6 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            {t(
              'platform.whatsapp.perIspNote',
              'Inbox, templates, campaigns, opt-ins and message logs belong to each ISP. Open them from the ISP admin portal.',
            )}
          </p>
        </CardContent>
      </Card>

      <form onSubmit={onSubmit} noValidate>
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">{t('platform.whatsapp.waha.title', 'Shared WAHA server')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="waha-base-url">{t('platform.whatsapp.waha.baseUrl', 'Base URL')}</Label>
              <Input
                id="waha-base-url"
                type="url"
                maxLength={255}
                placeholder="https://waha.example.com"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="waha-api-key">{t('platform.whatsapp.waha.apiKey', 'API key')}</Label>
              <Input
                id="waha-api-key"
                type="password"
                autoComplete="off"
                maxLength={4096}
                placeholder={
                  data.has_api_key
                    ? t('platform.whatsapp.waha.keepKey', 'Saved ({mask}). Leave blank to keep it.').replace(
                        '{mask}',
                        data.api_key_masked,
                      )
                    : ''
                }
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Can code="Platform.WhatsApp.Manage">
                <Button type="submit" disabled={save.isPending}>
                  <Save className="mr-1.5 h-4 w-4" />
                  {t('common.save', 'Save')}
                </Button>
              </Can>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
