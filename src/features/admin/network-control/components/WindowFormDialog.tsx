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
import { windowSchema, type WindowFormValues } from '../schemas/network-control.schema';
import { useDeleteWindow, useSaveWindow } from '../hooks/useNetworkControl';
import type { Day, SpeedWindow } from '../types';
import { DayPicker } from './DayPicker';
import { Field, SwitchRow } from './Field';
import { Can } from '@/lib/permissions';

export const ALL = 'all';

export function windowToForm(
  w: SpeedWindow | null,
  preset?: { spotId: string; day?: Day; hour?: number },
): WindowFormValues {
  if (w) {
    return {
      spotId: w.spotId === null ? ALL : String(w.spotId),
      label: w.label ?? '',
      days: w.days,
      from: w.from,
      to: w.to,
      downKbps: String(w.downKbps),
      upKbps: String(w.upKbps),
      enabled: w.enabled,
    };
  }
  const h = preset?.hour;
  return {
    spotId: preset?.spotId ?? ALL,
    label: '',
    days: preset?.day ? [preset.day] : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    from: h === undefined ? '00:00' : `${String(h).padStart(2, '0')}:00`,
    to: h === undefined ? '06:00' : `${String((h + 1) % 24).padStart(2, '0')}:00`,
    downKbps: '10240',
    upKbps: '5120',
    enabled: true,
  };
}

export function WindowFormDialog({
  open,
  onOpenChange,
  window: editing,
  initial,
  spots,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  window: SpeedWindow | null;
  initial: WindowFormValues;
  spots: { id: number; name: string }[];
}) {
  const { t } = useLocale();
  const save = useSaveWindow();
  const remove = useDeleteWindow();
  const [v, setV] = useState<WindowFormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(initial);
      setErrors({});
    }
  }, [open, initial]);

  const set = <K extends keyof WindowFormValues>(k: K, x: WindowFormValues[K]) =>
    setV((p) => ({ ...p, [k]: x }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = windowSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await save.mutateAsync({
        id: editing?.id,
        values: { ...parsed.data, spotId: parsed.data.spotId === ALL ? '' : parsed.data.spotId },
      });
      toast.success(t('admin.networkControl.speed.saved', 'Speed window saved'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const spotItems = [
    { value: ALL, label: t('admin.networkControl.speed.allSpotsDefault', 'All spots (default)') },
    ...spots.map((s) => ({ value: String(s.id), label: s.name })),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('admin.networkControl.speed.editTitle', 'Edit speed window')
              : t('admin.networkControl.speed.addTitle', 'Add speed window')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <Field id="sw-spot" label={t('admin.networkControl.speed.appliesTo', 'Applies to')}>
            <Select
              value={v.spotId}
              onValueChange={(x) => x && set('spotId', String(x))}
              items={spotItems}
            >
              <SelectTrigger id="sw-spot">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {spotItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            id="sw-label"
            label={t('admin.networkControl.speed.label', 'Label')}
            error={errors.label}
          >
            <Input
              id="sw-label"
              placeholder={t('admin.networkControl.speed.labelHint', 'Night boost')}
              value={v.label}
              onChange={(e) => set('label', e.target.value)}
            />
          </Field>
          <Field
            id="sw-days"
            label={t('admin.networkControl.speed.days', 'Days')}
            error={errors.days}
          >
            <DayPicker id="sw-days" value={v.days} onChange={(d) => set('days', d)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field
              id="sw-from"
              label={t('admin.networkControl.speed.from', 'From')}
              error={errors.from}
            >
              <Input
                id="sw-from"
                type="time"
                value={v.from}
                onChange={(e) => set('from', e.target.value)}
              />
            </Field>
            <Field id="sw-to" label={t('admin.networkControl.speed.to', 'To')} error={errors.to}>
              <Input
                id="sw-to"
                type="time"
                value={v.to}
                onChange={(e) => set('to', e.target.value)}
              />
            </Field>
            <Field
              id="sw-down"
              label={t('admin.networkControl.speed.down', 'Download kbps')}
              error={errors.downKbps}
            >
              <Input
                id="sw-down"
                inputMode="numeric"
                value={v.downKbps}
                onChange={(e) => set('downKbps', e.target.value)}
              />
            </Field>
            <Field
              id="sw-up"
              label={t('admin.networkControl.speed.up', 'Upload kbps')}
              error={errors.upKbps}
            >
              <Input
                id="sw-up"
                inputMode="numeric"
                value={v.upKbps}
                onChange={(e) => set('upKbps', e.target.value)}
              />
            </Field>
          </div>
          <p className="text-muted-foreground text-xs">
            {t(
              'admin.networkControl.speed.wrapHint',
              'An end time before the start runs past midnight. The same start and end means the whole day.',
            )}
          </p>
          <SwitchRow
            id="sw-on"
            label={t('admin.networkControl.speed.enabled', 'Active')}
            checked={v.enabled}
            onChange={(x) => set('enabled', x)}
          />
          <DialogFooter className="gap-2">
            {editing ? (
              <Can code="NetworkControl.Edit">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive mr-auto"
                  disabled={remove.isPending}
                  onClick={() =>
                    remove.mutate(editing.id, {
                      onSuccess: () => {
                        toast.success(
                          t('admin.networkControl.speed.deleted', 'Speed window deleted'),
                        );
                        onOpenChange(false);
                      },
                      onError: (error) => handleApiError(error),
                    })
                  }
                >
                  {t('common.delete', 'Delete')}
                </Button>
              </Can>
            ) : null}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Can code="NetworkControl.Edit">
              <Button type="submit" disabled={save.isPending}>
                {t('common.save', 'Save')}
              </Button>
            </Can>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
