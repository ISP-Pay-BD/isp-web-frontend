'use client';

import { toast } from 'sonner';
import { Copy } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';

/** Shows an agent token once, with the spot code and install command. */
export function SecretDialog({
  open,
  onOpenChange,
  token,
  spotCode,
  deviceKind,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  token: string | null;
  spotCode: string | null;
  deviceKind: 'openwrt' | 'mikrotik' | null;
}) {
  const { t } = useLocale();
  const api = (process.env.NEXT_PUBLIC_API_URL ?? 'https://api.example.com').replace(/\/$/, '');
  const command =
    deviceKind === 'mikrotik'
      ? `:global isppayToken "${token ?? ''}"`
      : `sh /tmp/install.sh ${api} ${token ?? ''}`;
  const copy = (v: string) => {
    void navigator.clipboard?.writeText(v);
    toast.success(t('admin.guestWifi.secret.copied', 'Copied'));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t('admin.guestWifi.secret.title', 'Agent token')}</DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestWifi.secret.hint',
              'Copy it now: it is shown only once. Rotate it from the spot list if it is lost.',
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {spotCode ? (
            <div>
              <p className="text-muted-foreground text-xs">
                {t('admin.guestWifi.secret.code', 'Spot code (captive page /wifi/CODE)')}
              </p>
              <p className="font-mono text-lg font-semibold tracking-widest">{spotCode}</p>
            </div>
          ) : null}
          <div>
            <p className="text-muted-foreground text-xs">
              {t('admin.guestWifi.secret.token', 'Token')}
            </p>
            <div className="bg-muted/50 flex items-center gap-2 rounded-lg p-2">
              <code className="min-w-0 flex-1 font-mono text-xs break-all">{token}</code>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t('admin.guestWifi.secret.copy', 'Copy')}
                onClick={() => token && copy(token)}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">
              {deviceKind === 'mikrotik'
                ? t(
                    'admin.guestWifi.secret.mikrotik',
                    'Put this line in guest-spot.rsc (tools/guest-agent/mikrotik)',
                  )
                : t(
                    'admin.guestWifi.secret.openwrt',
                    'Run on the OpenWrt router (tools/guest-agent/openwrt)',
                  )}
            </p>
            <div className="bg-muted/50 flex items-center gap-2 rounded-lg p-2">
              <code className="min-w-0 flex-1 font-mono text-xs break-all">{command}</code>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t('admin.guestWifi.secret.copy', 'Copy')}
                onClick={() => copy(command)}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            {deviceKind === 'mikrotik' ? (
              <p className="text-muted-foreground mt-2 text-xs">
                {t(
                  'admin.guestWifi.secret.cacert',
                  'RouterOS older than 7.19: upload https://curl.se/ca/cacert.pem to the router as cacert.pem before /import, or the install stops.',
                )}
              </p>
            ) : null}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            {t('admin.guestWifi.secret.done', 'I saved it')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
