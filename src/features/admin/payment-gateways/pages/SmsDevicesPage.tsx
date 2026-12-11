'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Copy, Plus, Smartphone } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslations } from '@/i18n/locale-context';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useCan, useIsPopScoped } from '@/lib/permissions';
import { useSmsDeviceActions, useSmsDevices, type NewSmsDevice, type SmsDevice } from '../hooks/use-sms-devices';

/** Phones that forward bKash payment SMS. Each one signs its posts with its own secret. */
export function SmsDevicesPage() {
  const t = useTranslations();
  const can = useCan();
  // The device registry is ISP-level: a POP login gets 404.
  const popScoped = useIsPopScoped();
  const allowed = can('Gateways.Configure') && !popScoped;
  const { data, isLoading, isError, error, refetch } = useSmsDevices(allowed);
  const { create, revoke } = useSmsDeviceActions();
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [created, setCreated] = useState<NewSmsDevice | null>(null);
  const [revoking, setRevoking] = useState<SmsDevice | null>(null);

  if (popScoped) {
    return <EmptyState title={t('admin.smsDevices.ispOnly', 'SMS relay devices are managed by the ISP')} />;
  }
  if (isLoading) return <PageSkeleton rows={4} />;
  if (isError || !data) {
    return (
      <EmptyState
        variant="error"
        title={t('admin.smsDevices.loadFailed', 'Failed to load SMS relay devices')}
        description={errorMessage(error)}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const copy = (value: string) => {
    void navigator.clipboard?.writeText(value);
    toast.success(t('admin.smsDevices.copied', 'Copied'));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(label, {
      onSuccess: (device) => {
        setAdding(false);
        setLabel('');
        setCreated(device);
      },
    });
  };

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title={t('admin.smsDevices.title', 'SMS Relay Devices')}
        subtitle={t('admin.smsDevices.subtitle', 'Phones that forward bKash payment SMS. Messages from a revoked or unknown device are rejected.')}
        breadcrumb={[
          { label: t('common.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          { label: t('common.crumb.payment_gateways', 'Payment Gateways'), url: '/admin/payment-gateways' },
          { label: t('admin.smsDevices.title', 'SMS Relay Devices') },
        ]}
        actions={
          <Button size="sm" className="h-9 gap-1.5 text-xs" onClick={() => setAdding(true)} disabled={!allowed}>
            <Plus className="h-3.5 w-3.5" /> {t('admin.smsDevices.add', 'Add device')}
          </Button>
        }
      />

      {data.length === 0 ? (
        <EmptyState
          icon={<Smartphone className="h-6 w-6" />}
          title={t('admin.smsDevices.empty', 'No relay device yet')}
          description={t('admin.smsDevices.emptyDesc', 'Add a device, then enter its key and secret in the relay app on the phone.')}
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.smsDevices.colDevice', 'Device')}</TableHead>
                  <TableHead>{t('admin.smsDevices.colStatus', 'Status')}</TableHead>
                  <TableHead>{t('admin.smsDevices.colLastUsed', 'Last used')}</TableHead>
                  <TableHead>{t('admin.smsDevices.colAdded', 'Added')}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <p className="font-medium">{d.label || '—'}</p>
                      <p className="text-muted-foreground font-mono text-xs">{d.deviceKey}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" tone={d.status === 'active' ? 'success' : 'warning'}>
                        {d.status === 'active' ? t('admin.smsDevices.active', 'Active') : t('admin.smsDevices.statusRevoked', 'Revoked')}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{d.lastUsedAt || t('admin.smsDevices.never', 'Never')}</TableCell>
                    <TableCell className="font-mono text-xs">{d.createdAt || '—'}</TableCell>
                    <TableCell className="text-right">
                      {d.status === 'active' ? (
                        <Button variant="outline" size="sm" disabled={!allowed || revoke.isPending} onClick={() => setRevoking(d)}>
                          {t('admin.smsDevices.revoke', 'Revoke')}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t('admin.smsDevices.add', 'Add device')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sms-device-label">{t('admin.smsDevices.label', 'Name (optional)')}</Label>
              <Input id="sms-device-label" maxLength={120} value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={create.isPending}>{t('admin.smsDevices.create', 'Create')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={created !== null} onOpenChange={(o) => !o && setCreated(null)}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{t('admin.smsDevices.secretTitle', 'Device key and secret')}</DialogTitle>
            <DialogDescription>
              {t('admin.smsDevices.secretHint', 'Copy the secret now: it is shown only once. If it is lost, revoke this device and add a new one.')}
            </DialogDescription>
          </DialogHeader>
          {(
            [
              [t('admin.smsDevices.deviceKey', 'Device key'), created?.deviceKey ?? ''],
              [t('admin.smsDevices.secret', 'Secret'), created?.secret ?? ''],
            ] as const
          ).map(([name, value]) => (
            <div key={name}>
              <p className="text-muted-foreground text-xs">{name}</p>
              <div className="bg-muted/50 flex items-center gap-2 rounded-lg p-2">
                <code className="min-w-0 flex-1 font-mono text-xs break-all">{value}</code>
                <Button size="icon-sm" variant="ghost" aria-label={`${t('admin.smsDevices.copy', 'Copy')}: ${name}`} onClick={() => copy(value)}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.smsDevices.signing',
              'The relay app sends X-Device-Key, X-Timestamp (unix seconds) and X-Signature: hex HMAC-SHA256 of "timestamp.body" with the secret.',
            )}
          </p>
          <DialogFooter>
            <Button onClick={() => setCreated(null)}>{t('admin.smsDevices.done', 'I saved it')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(o) => !o && setRevoking(null)}
        title={t('admin.smsDevices.revokeTitle', 'Revoke this device?')}
        description={t('admin.smsDevices.revokeDesc', 'Payment SMS from {name} will be rejected. This cannot be undone.', {
          name: revoking?.label || revoking?.deviceKey || '',
        })}
        confirmLabel={t('admin.smsDevices.revoke', 'Revoke')}
        destructive
        onConfirm={() => {
          if (revoking) revoke.mutate(revoking.id);
          setRevoking(null);
        }}
      />
    </div>
  );
}
