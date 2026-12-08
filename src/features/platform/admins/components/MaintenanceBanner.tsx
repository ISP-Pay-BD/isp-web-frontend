'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/i18n/locale-context';
import { platformService } from '@/lib/api/services/platform.service';
import { handleApiError } from '@/lib/api/utils/error-handler';

/** The maintenance switch PHP shows above the Second Admins list. */
export function MaintenanceBanner() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const { data } = useQuery({
    queryKey: ['platform', 'maintenance-banner'],
    queryFn: ({ signal }) => platformService.getSoftwareSettings(signal),
  });
  const toggle = useMutation({
    meta: { silent: true },
    mutationFn: (on: boolean) => platformService.updateSoftwareSettings({ maintenance_mode: on }),
    onSuccess: (saved) => {
      qc.setQueryData(['platform', 'maintenance-banner'], saved);
      toast.success(
        saved.maintenanceMode
          ? t('platform.settings.maintenance.toast.enabled', 'Maintenance mode enabled')
          : t('platform.settings.maintenance.toast.disabled', 'Maintenance mode disabled'),
      );
    },
    onError: (err) => handleApiError(err),
  });

  if (!data) return null;
  const on = data.maintenanceMode;

  return (
    <div className="border-border/60 bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
      <p className="flex items-center gap-2">
        <Wrench className="h-4 w-4" aria-hidden />
        <span className="font-medium">{t('platform.admins.maintenance.title', 'Maintenance mode')}</span>
        <span className={on ? 'text-destructive font-semibold' : 'text-muted-foreground'}>
          {on ? t('platform.admins.maintenance.on', 'ON (visitors see 503)') : t('platform.admins.maintenance.off', 'OFF')}
        </span>
      </p>
      <Button
        size="sm"
        variant="outline"
        disabled={toggle.isPending}
        // Turning it on takes every portal offline, so that direction asks first.
        onClick={() => (on ? toggle.mutate(false) : setConfirming(true))}
      >
        {on
          ? t('platform.admins.maintenance.disable', 'Disable maintenance')
          : t('platform.admins.maintenance.enable', 'Enable maintenance')}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('platform.admins.maintenance.confirm', 'Enable maintenance mode?')}
        description={t('platform.admins.maintenance.confirmDesc', 'Visitors will see a maintenance page until you disable it.')}
        confirmLabel={t('platform.admins.maintenance.enable', 'Enable maintenance')}
        onConfirm={() => {
          setConfirming(false);
          toggle.mutate(true);
        }}
      />
    </div>
  );
}
