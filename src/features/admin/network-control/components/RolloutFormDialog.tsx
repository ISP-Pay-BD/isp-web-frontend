'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { fieldErrors } from '@/features/admin/guest-wifi/schemas/guest.schema';
import { rolloutSchema, type RolloutFormValues } from '../schemas/network-control.schema';
import { useCreateRollout } from '../hooks/useNetworkControl';
import type { FirmwareImage, InventoryRow } from '../types';
import { Field, SwitchRow } from './Field';

export const emptyRollout = (): RolloutFormValues => ({
  imageId: '',
  name: '',
  spotIds: [],
  batchMode: 'size',
  batchSize: '5',
  batchPercent: '10',
  batchIntervalMinutes: '30',
  failureThresholdPercent: '20',
  minReports: '3',
  deviceTimeoutMinutes: '120',
  startNow: true,
  scheduledAt: '',
});

/** Routers an image can go to: same vendor, model matching (case-insensitive), not already on it. */
export function eligible(
  image: FirmwareImage | undefined,
  inventory: InventoryRow[],
): InventoryRow[] {
  if (!image) return [];
  return inventory.filter(
    (r) =>
      r.deviceKind === image.vendor &&
      (r.model ?? '').toLowerCase() === image.model.toLowerCase() &&
      r.firmwareVersion !== image.version,
  );
}

export function RolloutFormDialog({
  open,
  onOpenChange,
  images,
  inventory,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  images: FirmwareImage[];
  inventory: InventoryRow[];
}) {
  const { t, te } = useLocale();
  const create = useCreateRollout();
  const [v, setV] = useState<RolloutFormValues>(emptyRollout);
  const [pick, setPick] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(emptyRollout());
      setPick(false);
      setErrors({});
    }
  }, [open]);

  const set = <K extends keyof RolloutFormValues>(k: K, x: RolloutFormValues[K]) =>
    setV((p) => ({ ...p, [k]: x }));
  const active = images.filter((i) => i.active);
  const image = active.find((i) => String(i.id) === v.imageId);
  // The React compiler memoises these; a manual useMemo keyed on the
  // per-render `image` lookup could not be preserved and skipped compilation.
  const targets = eligible(image, inventory);
  const sameVendor = image
    ? inventory.filter((r) => r.deviceKind === image.vendor && r.firmwareVersion !== image.version)
    : [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = rolloutSchema.safeParse({ ...v, spotIds: pick ? v.spotIds : [] });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    if (pick && parsed.data.spotIds.length === 0) {
      setErrors({ spotIds: 'Pick at least one router' });
      return;
    }
    try {
      await create.mutateAsync(parsed.data);
      toast.success(t('admin.networkControl.firmware.rolloutCreated', 'Rollout created'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const imageItems = active.map((i) => ({
    value: String(i.id),
    label: `${i.model} · ${i.version}`,
  }));
  const modeItems = [
    {
      value: 'size',
      label: t('admin.networkControl.firmware.batchBySize', 'Fixed number of routers'),
    },
    {
      value: 'percent',
      label: t('admin.networkControl.firmware.batchByPercent', 'Percent of all routers'),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{t('admin.networkControl.firmware.newRollout', 'New rollout')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="ro-image"
              label={t('admin.networkControl.firmware.image', 'Firmware *')}
              error={errors.imageId}
            >
              <Select
                value={v.imageId || null}
                onValueChange={(x) => {
                  if (!x) return;
                  const img = active.find((i) => String(i.id) === x);
                  setV((p) => ({
                    ...p,
                    imageId: String(x),
                    spotIds: [],
                    name: p.name || (img ? `${img.model} → ${img.version}` : ''),
                  }));
                }}
                items={imageItems}
              >
                <SelectTrigger id="ro-image">
                  <SelectValue
                    placeholder={t('admin.networkControl.firmware.pickImage', 'Pick firmware')}
                  />
                </SelectTrigger>
                <SelectContent>
                  {imageItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              id="ro-name"
              label={t('admin.networkControl.firmware.rolloutName', 'Name *')}
              error={errors.name}
            >
              <Input id="ro-name" value={v.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
          </div>

          {image ? (
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm">
                {t(
                  'admin.networkControl.firmware.matching',
                  '{n} routers of this model need the upgrade.',
                  {
                    n: targets.length,
                  },
                )}
              </p>
              <SwitchRow
                id="ro-pick"
                label={t('admin.networkControl.firmware.pickRouters', 'Only selected routers')}
                checked={pick}
                onChange={setPick}
              />
              {pick ? (
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {sameVendor.map((r) => (
                    <li key={r.spotId} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        id={`ro-spot-${r.spotId}`}
                        checked={v.spotIds.includes(r.spotId)}
                        onCheckedChange={(x) =>
                          set(
                            'spotIds',
                            x === true
                              ? [...v.spotIds, r.spotId]
                              : v.spotIds.filter((s) => s !== r.spotId),
                          )
                        }
                      />
                      <label htmlFor={`ro-spot-${r.spotId}`} className="flex-1">
                        {r.spotName}{' '}
                        <span className="text-muted-foreground font-mono text-xs">
                          {r.model ?? '?'} · {r.firmwareVersion ?? '?'}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : null}
              {errors.spotIds ? (
                <p className="text-destructive text-xs">{te(errors.spotIds)}</p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ro-mode" label={t('admin.networkControl.firmware.batchMode', 'Batch')}>
              <Select
                value={v.batchMode}
                onValueChange={(x) => x && set('batchMode', x as RolloutFormValues['batchMode'])}
                items={modeItems}
              >
                <SelectTrigger id="ro-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {modeItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {v.batchMode === 'size' ? (
              <Field
                id="ro-size"
                label={t('admin.networkControl.firmware.batchSize', 'Routers per batch')}
                error={errors.batchSize}
              >
                <Input
                  id="ro-size"
                  inputMode="numeric"
                  value={v.batchSize}
                  onChange={(e) => set('batchSize', e.target.value)}
                />
              </Field>
            ) : (
              <Field
                id="ro-pct"
                label={t('admin.networkControl.firmware.batchPercent', 'Percent per batch')}
                error={errors.batchPercent}
              >
                <Input
                  id="ro-pct"
                  inputMode="numeric"
                  value={v.batchPercent}
                  onChange={(e) => set('batchPercent', e.target.value)}
                />
              </Field>
            )}
            <Field
              id="ro-interval"
              label={t('admin.networkControl.firmware.interval', 'Minutes between batches')}
              error={errors.batchIntervalMinutes}
            >
              <Input
                id="ro-interval"
                inputMode="numeric"
                value={v.batchIntervalMinutes}
                onChange={(e) => set('batchIntervalMinutes', e.target.value)}
              />
            </Field>
            <Field
              id="ro-timeout"
              label={t('admin.networkControl.firmware.timeout', 'Minutes a router may take')}
              error={errors.deviceTimeoutMinutes}
            >
              <Input
                id="ro-timeout"
                inputMode="numeric"
                value={v.deviceTimeoutMinutes}
                onChange={(e) => set('deviceTimeoutMinutes', e.target.value)}
              />
            </Field>
            <Field
              id="ro-threshold"
              label={t('admin.networkControl.firmware.threshold', 'Pause when failures exceed (%)')}
              error={errors.failureThresholdPercent}
            >
              <Input
                id="ro-threshold"
                inputMode="numeric"
                value={v.failureThresholdPercent}
                onChange={(e) => set('failureThresholdPercent', e.target.value)}
              />
            </Field>
            <Field
              id="ro-min"
              label={t(
                'admin.networkControl.firmware.minReports',
                'After at least this many results',
              )}
              error={errors.minReports}
            >
              <Input
                id="ro-min"
                inputMode="numeric"
                value={v.minReports}
                onChange={(e) => set('minReports', e.target.value)}
              />
            </Field>
          </div>

          <SwitchRow
            id="ro-now"
            label={t('admin.networkControl.firmware.startNow', 'Start now')}
            checked={v.startNow}
            onChange={(x) => set('startNow', x)}
          />
          {!v.startNow ? (
            <Field
              id="ro-when"
              label={t('admin.networkControl.firmware.startAt', 'Start at')}
              error={errors.scheduledAt}
            >
              <Input
                id="ro-when"
                type="datetime-local"
                value={v.scheduledAt}
                onChange={(e) => set('scheduledAt', e.target.value)}
              />
            </Field>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {t('admin.networkControl.firmware.createRollout', 'Create rollout')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
