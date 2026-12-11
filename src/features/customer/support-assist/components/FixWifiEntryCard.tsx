'use client';

import { Can } from '@/lib/permissions';
import Link from 'next/link';
import { Headset, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';

/** Dashboard entry point to the "Fix my Wi-Fi" check (and remote help). */
export function FixWifiEntryCard() {
  const { t } = useLocale();
  return (
    <div className="border-primary/25 bg-primary/5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary rounded-lg p-2">
          <Wand2 className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-semibold">
            {t('supportAssist.entry.title', 'Internet not working?')}
          </p>
          <p className="text-muted-foreground text-xs">
            {t(
              'supportAssist.entry.desc',
              'Run a quick check. We find the cause and give you one-tap fixes.',
            )}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Can code="Portal.RemoteHelp.View">
          <Button
            variant="outline"
            className="h-10 gap-1.5"
            render={<Link href="/customer/remote-help" />}
          >
            <Headset className="h-4 w-4" />
            {t('supportAssist.entry.remote', 'Remote help')}
          </Button>
        </Can>
        <Button className="h-10 gap-1.5 font-semibold" render={<Link href="/customer/fix-wifi" />}>
          <Wand2 className="h-4 w-4" />
          {t('supportAssist.entry.cta', 'Fix my Wi-Fi')}
        </Button>
      </div>
    </div>
  );
}
