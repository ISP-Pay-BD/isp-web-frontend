'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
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
import { DayPicker } from '@/features/admin/network-control/components/DayPicker';
import { Field } from '@/features/admin/network-control/components/Field';
import {
  deviceSchema,
  type DeviceFormValues,
  type RuleFormValues,
} from '@/features/admin/network-control/schemas/network-control.schema';
import { SCHOOL_DAYS, type ParentalDevice } from '@/features/admin/network-control/types';
import { useSaveDevice, type HomeRouter, type KnownDevice } from '../hooks/useParental';

const ANY = 'any';
const MANUAL = 'manual';

export const schoolNight = (): RuleFormValues => ({
  days: [...SCHOOL_DAYS],
  from: '22:00',
  to: '07:00',
  enabled: true,
});

export function deviceToForm(d: ParentalDevice | null): DeviceFormValues {
  return {
    macAddress: d?.macAddress ?? '',
    label: d?.label ?? '',
    spotId: d?.spotId ? String(d.spotId) : '',
    rules: d
      ? d.rules.map((r) => ({ days: r.days, from: r.from, to: r.to, enabled: r.enabled }))
      : [schoolNight()],
  };
}

/** Rule errors come back as `rules` + index; show one message per rule row. */
function ruleErrors(issues: { path: PropertyKey[]; message: string }[]): Record<number, string> {
  const out: Record<number, string> = {};
  for (const i of issues) {
    if (i.path[0] === 'rules' && typeof i.path[1] === 'number' && !out[i.path[1]])
      out[i.path[1]] = i.message;
  }
  return out;
}

export function DeviceDialog({
  open,
  onOpenChange,
  device,
  known,
  routers,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  device: ParentalDevice | null;
  known: KnownDevice[];
  routers: HomeRouter[];
}) {
  const { t, te } = useLocale();
  const save = useSaveDevice();
  const [v, setV] = useState<DeviceFormValues>(() => deviceToForm(device));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

  useEffect(() => {
    if (open) {
      setV(deviceToForm(device));
      setErrors({});
      setRowErrors({});
    }
  }, [open, device]);

  const set = <K extends keyof DeviceFormValues>(k: K, x: DeviceFormValues[K]) =>
    setV((p) => ({ ...p, [k]: x }));
  const setRule = (i: number, r: Partial<RuleFormValues>) =>
    setV((p) => ({ ...p, rules: p.rules.map((x, j) => (j === i ? { ...x, ...r } : x)) }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = deviceSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setRowErrors(ruleErrors(parsed.error.issues));
      return;
    }
    try {
      await save.mutateAsync({ id: device?.id, values: parsed.data });
      toast.success(t('customer.parental.saved', 'Device saved'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const knownItems = [
    { value: MANUAL, label: t('customer.parental.typeMac', 'Type a MAC address') },
    ...known.map((k) => ({
      value: k.macAddress,
      label: `${k.hostname || k.macAddress} · ${k.spotName}`,
    })),
  ];
  const routerItems = [
    { value: ANY, label: t('customer.parental.allRouters', 'All my routers') },
    ...routers.map((r) => ({ value: String(r.id), label: r.name })),
  ];
  const pickedKnown = known.some((k) => k.macAddress === v.macAddress) ? v.macAddress : MANUAL;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {device
              ? t('customer.parental.editTitle', 'Edit device')
              : t('customer.parental.addTitle', 'Add a device')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          {known.length > 0 ? (
            <Field id="pc-known" label={t('customer.parental.pick', 'Device seen on your router')}>
              <Select
                value={pickedKnown}
                items={knownItems}
                onValueChange={(x) => {
                  if (!x || x === MANUAL) return;
                  const k = known.find((d) => d.macAddress === x);
                  setV((p) => ({
                    ...p,
                    macAddress: String(x),
                    label: p.label || k?.hostname || '',
                  }));
                }}
              >
                <SelectTrigger id="pc-known">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {knownItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="pc-mac"
              label={t('customer.parental.mac', 'MAC address *')}
              error={errors.macAddress}
            >
              <Input
                id="pc-mac"
                className="font-mono"
                placeholder="AA:BB:CC:DD:EE:FF"
                value={v.macAddress}
                onChange={(e) => set('macAddress', e.target.value)}
              />
            </Field>
            <Field
              id="pc-label"
              label={t('customer.parental.label', 'Name *')}
              error={errors.label}
            >
              <Input
                id="pc-label"
                placeholder={t('customer.parental.labelHint', "Rafi's tablet")}
                value={v.label}
                onChange={(e) => set('label', e.target.value)}
              />
            </Field>
          </div>
          {routers.length > 1 ? (
            <Field id="pc-router" label={t('customer.parental.router', 'Router')}>
              <Select
                value={v.spotId || ANY}
                items={routerItems}
                onValueChange={(x) => x && set('spotId', x === ANY ? '' : String(x))}
              >
                <SelectTrigger id="pc-router">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {routerItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                {t('customer.parental.offTimes', 'Internet off-times')}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={v.rules.length >= 10}
                onClick={() => set('rules', [...v.rules, schoolNight()])}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                {t('customer.parental.addTime', 'Add time')}
              </Button>
            </div>
            {v.rules.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                {t(
                  'customer.parental.noTimes',
                  'No off-times: the device is only limited when you pause it.',
                )}
              </p>
            ) : null}
            {v.rules.map((r, i) => (
              <div key={i} className="space-y-2 rounded-lg border p-3">
                <DayPicker value={r.days} onChange={(d) => setRule(i, { days: d })} />
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <label className="text-muted-foreground text-xs" htmlFor={`pc-from-${i}`}>
                      {t('customer.parental.from', 'Off from')}
                    </label>
                    <Input
                      id={`pc-from-${i}`}
                      type="time"
                      value={r.from}
                      onChange={(e) => setRule(i, { from: e.target.value })}
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="text-muted-foreground text-xs" htmlFor={`pc-to-${i}`}>
                      {t('customer.parental.to', 'Back on at')}
                    </label>
                    <Input
                      id={`pc-to-${i}`}
                      type="time"
                      value={r.to}
                      onChange={(e) => setRule(i, { to: e.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('common.delete', 'Delete')}
                    onClick={() =>
                      set(
                        'rules',
                        v.rules.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <Trash2 className="text-destructive h-4 w-4" />
                  </Button>
                </div>
                {rowErrors[i] ? (
                  <p className="text-destructive text-xs">{te(rowErrors[i])}</p>
                ) : null}
              </div>
            ))}
          </div>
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
