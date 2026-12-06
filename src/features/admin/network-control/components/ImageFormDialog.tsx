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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
import { imageSchema, type ImageFormValues } from '../schemas/network-control.schema';
import { useSaveImage } from '../hooks/useNetworkControl';
import type { FirmwareImage, Vendor } from '../types';
import { Field, SwitchRow } from './Field';

export function imageToForm(i: FirmwareImage | null): ImageFormValues {
  return {
    vendor: i?.vendor ?? 'openwrt',
    model: i?.model ?? '',
    version: i?.version ?? '',
    url: i?.url ?? '',
    sha256: i?.sha256 ?? '',
    sizeBytes: i?.sizeBytes ? String(i.sizeBytes) : '',
    releaseNotes: i?.releaseNotes ?? '',
    active: i?.active ?? true,
  };
}

export function ImageFormDialog({
  open,
  onOpenChange,
  image,
  models,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  image: FirmwareImage | null;
  /** Models the routers reported, offered as suggestions. */
  models: string[];
}) {
  const { t } = useLocale();
  const save = useSaveImage();
  const [v, setV] = useState<ImageFormValues>(() => imageToForm(image));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const locked = (image?.rollouts ?? 0) > 0;

  useEffect(() => {
    if (open) {
      setV(imageToForm(image));
      setErrors({});
    }
  }, [open, image]);

  const set = <K extends keyof ImageFormValues>(k: K, x: ImageFormValues[K]) =>
    setV((p) => ({ ...p, [k]: x }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = imageSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await save.mutateAsync({ id: image?.id, values: parsed.data });
      toast.success(t('admin.networkControl.firmware.imageSaved', 'Firmware saved'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const vendorItems = [
    { value: 'openwrt', label: 'OpenWrt' },
    { value: 'mikrotik', label: 'MikroTik RouterOS' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {image
              ? t('admin.networkControl.firmware.editImage', 'Edit firmware')
              : t('admin.networkControl.firmware.addImage', 'Register firmware')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          {locked ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
              {t(
                'admin.networkControl.firmware.lockedNote',
                'A rollout uses this image, so only the notes and the active switch can change.',
              )}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="fw-vendor"
              label={t('admin.networkControl.firmware.vendor', 'Vendor')}
              error={errors.vendor}
            >
              <Select
                value={v.vendor}
                onValueChange={(x) => x && set('vendor', x as Vendor)}
                items={vendorItems}
                disabled={locked}
              >
                <SelectTrigger id="fw-vendor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vendorItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              id="fw-model"
              label={t('admin.networkControl.firmware.model', 'Router model *')}
              error={errors.model}
              hint={t(
                'admin.networkControl.firmware.modelHint',
                'Exactly as the router reports it, e.g. tplink,archer-c6-v3',
              )}
            >
              <Input
                id="fw-model"
                list="fw-models"
                value={v.model}
                disabled={locked}
                onChange={(e) => set('model', e.target.value)}
              />
              <datalist id="fw-models">
                {models.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </Field>
            <Field
              id="fw-version"
              label={t('admin.networkControl.firmware.version', 'Version *')}
              error={errors.version}
            >
              <Input
                id="fw-version"
                value={v.version}
                disabled={locked}
                onChange={(e) => set('version', e.target.value)}
              />
            </Field>
            <Field
              id="fw-size"
              label={t('admin.networkControl.firmware.size', 'Size in bytes')}
              error={errors.sizeBytes}
            >
              <Input
                id="fw-size"
                inputMode="numeric"
                value={v.sizeBytes}
                onChange={(e) => set('sizeBytes', e.target.value)}
              />
            </Field>
            <Field
              id="fw-url"
              className="sm:col-span-2"
              label={t('admin.networkControl.firmware.url', 'Download link *')}
              error={errors.url}
              hint={t(
                'admin.networkControl.firmware.urlHint',
                'The routers download it from here; it must be reachable from the internet.',
              )}
            >
              <Input
                id="fw-url"
                value={v.url}
                disabled={locked}
                onChange={(e) => set('url', e.target.value)}
              />
            </Field>
            <Field id="fw-sha" className="sm:col-span-2" label="SHA-256 *" error={errors.sha256}>
              <Input
                id="fw-sha"
                className="font-mono text-xs"
                value={v.sha256}
                disabled={locked}
                onChange={(e) => set('sha256', e.target.value)}
              />
            </Field>
            <Field
              id="fw-notes"
              className="sm:col-span-2"
              label={t('admin.networkControl.firmware.notes', 'Release notes')}
              error={errors.releaseNotes}
            >
              <Textarea
                id="fw-notes"
                rows={3}
                value={v.releaseNotes}
                onChange={(e) => set('releaseNotes', e.target.value)}
              />
            </Field>
          </div>
          <SwitchRow
            id="fw-active"
            label={t('admin.networkControl.firmware.active', 'Can be rolled out')}
            checked={v.active}
            onChange={(x) => set('active', x)}
          />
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
