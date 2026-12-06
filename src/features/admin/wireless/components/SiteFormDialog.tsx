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
import { useRouterOptions } from '@/features/admin/routers/hooks/useRouters';
import { siteSchema, type SiteFormValues } from '../schemas/wireless.schema';
import { useSaveSite } from '../hooks/useWireless';
import type { WirelessSite } from '../types';

const NONE = 'none';

function toForm(s: WirelessSite | null): SiteFormValues {
  return {
    name: s?.name ?? '',
    controllerRouterId: s?.controllerRouterId ? String(s.controllerRouterId) : '',
    controllerKind: s?.controllerKind ?? 'capsman_v7',
    address: s?.address ?? '',
    latitude: s?.latitude != null ? String(s.latitude) : '',
    longitude: s?.longitude != null ? String(s.longitude) : '',
    alertPhone: s?.alertPhone ?? '',
    status: s?.status ?? 'active',
  };
}

export function SiteFormDialog({
  open,
  onOpenChange,
  site,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  site: WirelessSite | null;
}) {
  const { t, te } = useLocale();
  const save = useSaveSite();
  const routers = useRouterOptions();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SiteFormValues>({ resolver: zodResolver(siteSchema), values: toForm(site) });

  const err = (key: keyof SiteFormValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const onSubmit = async (values: SiteFormValues) => {
    try {
      await save.mutateAsync({ id: site?.id, values });
      toast.success(
        site
          ? t('admin.wireless.sites.updated', 'Site updated')
          : t('admin.wireless.sites.created', 'Site added'),
      );
      onOpenChange(false);
    } catch (e) {
      handleApiError(e, setError);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>
            {site
              ? t('admin.wireless.sites.editTitle', 'Edit site')
              : t('admin.wireless.sites.addTitle', 'Add site')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.wireless.sites.formHint',
              'A site is one place (office, hotel, campus) whose access points are run by one MikroTik CAPsMAN controller.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="site-name">{t('admin.wireless.sites.fieldName', 'Site name *')}</Label>
            <Input
              id="site-name"
              aria-invalid={Boolean(errors.name) || undefined}
              {...register('name')}
            />
            {err('name')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="site-router">
                {t('admin.wireless.sites.fieldController', 'Controller router')}
              </Label>
              <Controller
                control={control}
                name="controllerRouterId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(v) => field.onChange(v && v !== NONE ? String(v) : '')}
                  >
                    <SelectTrigger id="site-router">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>
                        {t('admin.wireless.sites.noController', 'Not linked yet')}
                      </SelectItem>
                      {(routers.data ?? []).map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} ({r.host})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site-kind">
                {t('admin.wireless.sites.fieldKind', 'Controller type')}
              </Label>
              <Controller
                control={control}
                name="controllerKind"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="site-kind">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="capsman_v7">
                        {t('admin.wireless.sites.kindV7', 'RouterOS 7 (wifi CAPsMAN)')}
                      </SelectItem>
                      <SelectItem value="capsman_v6">
                        {t('admin.wireless.sites.kindV6', 'RouterOS 6 (classic CAPsMAN)')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="site-address">
              {t('admin.wireless.sites.fieldAddress', 'Address')}
            </Label>
            <Input id="site-address" {...register('address')} />
            {err('address')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="site-lat">{t('admin.wireless.fieldLat', 'Latitude')}</Label>
              <Input
                id="site-lat"
                inputMode="decimal"
                className="font-mono"
                placeholder="23.8103"
                {...register('latitude')}
              />
              {err('latitude')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site-lng">{t('admin.wireless.fieldLng', 'Longitude')}</Label>
              <Input
                id="site-lng"
                inputMode="decimal"
                className="font-mono"
                placeholder="90.4125"
                {...register('longitude')}
              />
              {err('longitude')}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="site-phone">
                {t('admin.wireless.sites.fieldPhone', 'Alert SMS number')}
              </Label>
              <Input
                id="site-phone"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                {...register('alertPhone')}
              />
              <p className="text-muted-foreground text-xs">
                {t(
                  'admin.wireless.sites.phoneHint',
                  'Gets an SMS when an AP goes down or comes back.',
                )}
              </p>
              {err('alertPhone')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site-status">
                {t('admin.wireless.sites.fieldStatus', 'Monitoring')}
              </Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="site-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">
                        {t('admin.wireless.sites.active', 'Active')}
                      </SelectItem>
                      <SelectItem value="paused">
                        {t('admin.wireless.sites.paused', 'Paused')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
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
