'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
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
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { CustomerPicker } from '@/features/admin/customer-payments/components/CustomerPicker';
import type { CustomerOption } from '@/features/admin/customer-payments/types';
import { useNasList } from '@/features/admin/radius/hooks/useRadius';
import { fieldErrors, spotSchema, type SpotFormValues } from '../schemas/guest.schema';
import { useSaveSpot, type SavedSpot } from '../hooks/useGuestWifi';
import { hhmm, type GuestSpot } from '../types';

const AUTO = 'auto';

export function spotToForm(s: GuestSpot | null): SpotFormValues {
  return {
    name: s?.name ?? '',
    ownerCustomerId: s?.ownerCustomerId ? String(s.ownerCustomerId) : '',
    deviceKind: s?.deviceKind ?? 'openwrt',
    nasId: s?.nasId ? String(s.nasId) : '',
    sharingEnabled: s?.sharingEnabled ?? true,
    scheduleEnabled: s?.scheduleEnabled ?? false,
    scheduleFrom: hhmm(s?.scheduleFrom) || '08:00',
    scheduleTo: hhmm(s?.scheduleTo) || '23:00',
    maxGuests: String(s?.maxGuests ?? 10),
    guestDownKbps: String(s?.guestDownKbps ?? 5120),
    guestUpKbps: String(s?.guestUpKbps ?? 2048),
    ownerSharePercent: s?.ownerSharePercent != null ? String(s.ownerSharePercent) : '',
    address: s?.address ?? '',
    latitude: s?.latitude != null ? String(s.latitude) : '',
    longitude: s?.longitude != null ? String(s.longitude) : '',
    disabled: s?.status === 'disabled',
  };
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id?: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const { te } = useLocale();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-destructive text-xs">{te(error)}</p> : null}
    </div>
  );
}

export function SpotFormDialog({
  open,
  onOpenChange,
  spot,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  spot: GuestSpot | null;
  onCreated: (saved: SavedSpot) => void;
}) {
  const { t } = useLocale();
  const save = useSaveSpot();
  const nas = useNasList();
  const [v, setV] = useState<SpotFormValues>(() => spotToForm(spot));
  const [owner, setOwner] = useState<CustomerOption | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setV(spotToForm(spot));
    setErrors({});
    setOwner(
      spot?.ownerCustomerId
        ? {
            id: String(spot.ownerCustomerId),
            name: spot.ownerName ?? '',
            mobile: '',
            packageName: null,
            packagePrice: null,
          }
        : null,
    );
  }, [open, spot]);

  const set = <K extends keyof SpotFormValues>(k: K, value: SpotFormValues[K]) =>
    setV((p) => ({ ...p, [k]: value }));

  const kindItems = [
    { value: 'openwrt', label: t('admin.guestWifi.spots.openwrt', 'OpenWrt (CoovaChilli)') },
    { value: 'mikrotik', label: t('admin.guestWifi.spots.mikrotik', 'MikroTik hotspot') },
  ];
  const nasItems = [
    { value: AUTO, label: t('admin.guestWifi.spots.nasAuto', 'Create one for this spot') },
    ...(nas.data ?? []).map((n) => ({
      value: String(n.id),
      label: `${n.shortname ?? n.nasname} (${n.nasname})`,
    })),
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const values = { ...v, ownerCustomerId: owner?.id ?? '' };
    const parsed = spotSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      const saved = await save.mutateAsync({ id: spot?.id, values: parsed.data });
      toast.success(
        spot
          ? t('admin.guestWifi.spots.updated', 'Spot updated')
          : t('admin.guestWifi.spots.created', 'Spot added'),
      );
      onOpenChange(false);
      if (!spot) onCreated(saved);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {spot
              ? t('admin.guestWifi.spots.editTitle', 'Edit spot')
              : t('admin.guestWifi.spots.addTitle', 'Add spot')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestWifi.spots.formHint',
              "A spot is a customer's router that shares an open guest SSID. The owner earns a share of every pass sold on it.",
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <Field
            id="spot-name"
            label={t('admin.guestWifi.spots.fieldName', 'Name *')}
            error={errors.name}
          >
            <Input id="spot-name" value={v.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label={t('admin.guestWifi.spots.fieldOwner', 'Owner (customer)')}>
            <CustomerPicker value={owner} onChange={setOwner} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="spot-kind" label={t('admin.guestWifi.spots.fieldDevice', 'Router type')}>
              <Select
                value={v.deviceKind}
                onValueChange={(x) => x && set('deviceKind', x as SpotFormValues['deviceKind'])}
                items={kindItems}
              >
                <SelectTrigger id="spot-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openwrt">
                    {t('admin.guestWifi.spots.openwrt', 'OpenWrt (CoovaChilli)')}
                  </SelectItem>
                  <SelectItem value="mikrotik">
                    {t('admin.guestWifi.spots.mikrotik', 'MikroTik hotspot')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="spot-nas" label={t('admin.guestWifi.spots.fieldNas', 'RADIUS client')}>
              <Select
                value={v.nasId || AUTO}
                onValueChange={(x) => set('nasId', x && x !== AUTO ? String(x) : '')}
                items={nasItems}
              >
                <SelectTrigger id="spot-nas">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AUTO}>
                    {t('admin.guestWifi.spots.nasAuto', 'Create one for this spot')}
                  </SelectItem>
                  {(nas.data ?? []).map((n) => (
                    <SelectItem key={n.id} value={String(n.id)}>
                      {n.shortname ?? n.nasname} ({n.nasname})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              id="spot-max"
              label={t('admin.guestWifi.spots.fieldMax', 'Max guests')}
              error={errors.maxGuests}
            >
              <Input
                id="spot-max"
                inputMode="numeric"
                value={v.maxGuests}
                onChange={(e) => set('maxGuests', e.target.value)}
              />
            </Field>
            <Field
              id="spot-down"
              label={t('admin.guestWifi.spots.fieldDown', 'Download kbps')}
              error={errors.guestDownKbps}
            >
              <Input
                id="spot-down"
                inputMode="numeric"
                value={v.guestDownKbps}
                onChange={(e) => set('guestDownKbps', e.target.value)}
              />
            </Field>
            <Field
              id="spot-up"
              label={t('admin.guestWifi.spots.fieldUp', 'Upload kbps')}
              error={errors.guestUpKbps}
            >
              <Input
                id="spot-up"
                inputMode="numeric"
                value={v.guestUpKbps}
                onChange={(e) => set('guestUpKbps', e.target.value)}
              />
            </Field>
          </div>
          <Field
            id="spot-share"
            label={t('admin.guestWifi.spots.fieldShare', 'Owner share % (empty = default)')}
            error={errors.ownerSharePercent}
          >
            <Input
              id="spot-share"
              inputMode="decimal"
              value={v.ownerSharePercent}
              onChange={(e) => set('ownerSharePercent', e.target.value)}
            />
          </Field>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="spot-sharing">
              {t('admin.guestWifi.spots.fieldSharing', 'Sharing on')}
            </Label>
            <Switch
              id="spot-sharing"
              checked={v.sharingEnabled}
              onCheckedChange={(x) => set('sharingEnabled', x === true)}
            />
          </div>
          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="spot-schedule">
                {t('admin.guestWifi.spots.fieldSchedule', 'Only at these hours')}
              </Label>
              <Switch
                id="spot-schedule"
                checked={v.scheduleEnabled}
                onCheckedChange={(x) => set('scheduleEnabled', x === true)}
              />
            </div>
            {v.scheduleEnabled ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="spot-from"
                  label={t('admin.guestWifi.spots.fieldFrom', 'From')}
                  error={errors.scheduleFrom}
                >
                  <Input
                    id="spot-from"
                    type="time"
                    value={v.scheduleFrom}
                    onChange={(e) => set('scheduleFrom', e.target.value)}
                  />
                </Field>
                <Field
                  id="spot-to"
                  label={t('admin.guestWifi.spots.fieldTo', 'To')}
                  error={errors.scheduleTo}
                >
                  <Input
                    id="spot-to"
                    type="time"
                    value={v.scheduleTo}
                    onChange={(e) => set('scheduleTo', e.target.value)}
                  />
                </Field>
              </div>
            ) : null}
          </div>
          <Field
            id="spot-address"
            label={t('admin.guestWifi.spots.fieldAddress', 'Address')}
            error={errors.address}
          >
            <Input
              id="spot-address"
              value={v.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="spot-lat"
              label={t('admin.guestWifi.spots.fieldLat', 'Latitude')}
              error={errors.latitude}
            >
              <Input
                id="spot-lat"
                inputMode="decimal"
                className="font-mono"
                value={v.latitude}
                onChange={(e) => set('latitude', e.target.value)}
              />
            </Field>
            <Field
              id="spot-lng"
              label={t('admin.guestWifi.spots.fieldLng', 'Longitude')}
              error={errors.longitude}
            >
              <Input
                id="spot-lng"
                inputMode="decimal"
                className="font-mono"
                value={v.longitude}
                onChange={(e) => set('longitude', e.target.value)}
              />
            </Field>
          </div>
          {spot ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <Label htmlFor="spot-disabled">
                {t('admin.guestWifi.spots.fieldDisabled', 'Disabled')}
              </Label>
              <Switch
                id="spot-disabled"
                checked={v.disabled}
                onCheckedChange={(x) => set('disabled', x === true)}
              />
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
