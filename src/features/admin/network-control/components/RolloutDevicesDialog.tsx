'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocale } from '@/i18n/locale-context';
import { useRollout } from '../hooks/useNetworkControl';
import { deviceTone, fmtUtc, type DeviceStatus } from '../types';

export function useDeviceStatusLabel() {
  const { t } = useLocale();
  const labels: Record<DeviceStatus, string> = {
    queued: t('admin.networkControl.device.queued', 'Waiting'),
    pending: t('admin.networkControl.device.pending', 'Pending'),
    downloading: t('admin.networkControl.device.downloading', 'Downloading'),
    success: t('admin.networkControl.device.success', 'Upgraded'),
    failed: t('admin.networkControl.device.failed', 'Failed'),
    skipped: t('admin.networkControl.device.skipped', 'Offline, skipped'),
    cancelled: t('admin.networkControl.device.cancelled', 'Cancelled'),
  };
  return (s: DeviceStatus) => labels[s] ?? s;
}

/** Routers of one rollout with their batch and result. */
export function RolloutDevicesDialog({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { t } = useLocale();
  const detail = useRollout(id);
  const label = useDeviceStatusLabel();
  const r = detail.data?.rollout;

  return (
    <Dialog open={id !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>
            {r ? `${r.name} · ${r.version}` : t('admin.networkControl.firmware.devices', 'Routers')}
          </DialogTitle>
        </DialogHeader>
        {r?.pausedReason ? (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
            {r.pausedReason}
          </p>
        ) : null}
        {detail.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground text-left text-xs">
                <tr>
                  <th className="py-2 pr-3 font-medium">
                    {t('admin.networkControl.firmware.colRouter', 'Router')}
                  </th>
                  <th className="py-2 pr-3 font-medium">
                    {t('admin.networkControl.firmware.colBatch', 'Batch')}
                  </th>
                  <th className="py-2 pr-3 font-medium">
                    {t('admin.networkControl.firmware.colStatus', 'Status')}
                  </th>
                  <th className="py-2 pr-3 font-medium">
                    {t('admin.networkControl.firmware.colVersion', 'Version')}
                  </th>
                  <th className="py-2 font-medium">
                    {t('admin.networkControl.firmware.colReported', 'Last report')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(detail.data?.devices ?? []).map((d) => (
                  <tr key={d.id} className="border-t align-top">
                    <td className="py-2 pr-3">{d.spotName ?? `#${d.spotId}`}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{d.batchNo ?? '—'}</td>
                    <td className="py-2 pr-3">
                      <Badge variant="outline" tone={deviceTone(d.status)}>
                        {label(d.status)}
                      </Badge>
                      {d.message ? (
                        <p className="text-muted-foreground mt-1 text-xs">{d.message}</p>
                      ) : null}
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {d.fromVersion ?? '?'} → {d.currentVersion ?? '?'}
                    </td>
                    <td className="text-muted-foreground py-2 text-xs">{fmtUtc(d.reportedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
