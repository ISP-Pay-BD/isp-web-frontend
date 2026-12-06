'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { apSchema, type ApFormValues } from '../schemas/wireless.schema';
import { useSaveAp, useWirelessSites } from '../hooks/useWireless';
import type { AccessPoint } from '../types';

function toForm(a: AccessPoint | null, siteId?: number): ApFormValues {
  return {
    siteId: a ? String(a.siteId) : siteId ? String(siteId) : '',
    name: a?.name ?? '',
    macAddress: a?.macAddress ?? '',
    environment: a?.environment ?? 'indoor',
    latitude: a?.latitude != null ? String(a.latitude) : '',
    longitude: a?.longitude != null ? String(a.longitude) : '',
    notes: a?.notes ?? '',
  };
}

export function ApFormDialog({
  open,
  onOpenChange,
  ap,
  defaultSiteId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ap: AccessPoint | null;
  defaultSiteId?: number;
}) {
  const { t, te } = useLocale();
  const save = useSaveAp();
  const sites = useWirelessSites();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ApFormValues>({ resolver: zodResolver(apSchema), values: toForm(ap, defaultSiteId) });

  const err = (key: keyof ApFormValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const onSubmit = async (values: ApFormValues) => {
    try {
      await save.mutateAsync({ id: ap?.id, values });
      toast.success(
        ap
          ? t('admin.wireless.aps.updated', 'Access point updated')
          : t('admin.wireless.aps.created', 'Access point added'),
      );
      onOpenChange(false);
    } catch (e) {
      handleApiError(e, setError);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {ap
              ? t('admin.wireless.aps.editTitle', 'Edit access point')
              : t('admin.wireless.aps.addTitle', 'Add access point')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.wireless.aps.formHint',
              'APs that join the controller are added on their own. Add one by hand to name it or pin it on the map before it connects.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ap-site">{t('admin.wireless.fieldSite', 'Site *')}</Label>
              <Controller
                control={control}
                name="siteId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(String(v))}>
                    <SelectTrigger id="ap-site" aria-invalid={Boolean(errors.siteId) || undefined}>
                      <SelectValue placeholder={t('admin.wireless.pickSite', 'Pick a site')} />
                    </SelectTrigger>
                    <SelectContent>
                      {(sites.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {err('siteId')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ap-name">{t('admin.wireless.aps.fieldName', 'Name *')}</Label>
              <Input
                id="ap-name"
                placeholder="Lobby"
                aria-invalid={Boolean(errors.name) || undefined}
                {...register('name')}
              />
              {err('name')}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ap-mac">{t('admin.wireless.aps.fieldMac', 'Radio MAC *')}</Label>
              <Input
                id="ap-mac"
                className="font-mono"
                placeholder="48:A9:8A:00:00:01"
                aria-invalid={Boolean(errors.macAddress) || undefined}
                {...register('macAddress')}
              />
              {err('macAddress')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ap-env">{t('admin.wireless.aps.fieldEnv', 'Placement')}</Label>
              <Controller
                control={control}
                name="environment"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="ap-env">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="indoor">{t('admin.wireless.indoor', 'Indoor')}</SelectItem>
                      <SelectItem value="outdoor">
                        {t('admin.wireless.outdoor', 'Outdoor')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ap-lat">{t('admin.wireless.fieldLat', 'Latitude')}</Label>
              <Input
                id="ap-lat"
                inputMode="decimal"
                className="font-mono"
                {...register('latitude')}
              />
              {err('latitude')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ap-lng">{t('admin.wireless.fieldLng', 'Longitude')}</Label>
              <Input
                id="ap-lng"
                inputMode="decimal"
                className="font-mono"
                {...register('longitude')}
              />
              {err('longitude')}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-notes">{t('admin.wireless.aps.fieldNotes', 'Notes')}</Label>
            <Input id="ap-notes" {...register('notes')} />
            {err('notes')}
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('admin.wireless.saving', 'Saving...') : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
