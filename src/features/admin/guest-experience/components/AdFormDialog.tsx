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
import { fieldErrors } from '@/features/admin/guest-wifi/schemas/guest.schema';
import { useGuestSpots } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { adSchema, adToForm, type AdFormValues } from '../schemas';
import { useSaveAd } from '../hooks/useGuestExperience';
import type { AdCampaign } from '../types';

type TextKey = Exclude<keyof AdFormValues, 'mediaKind' | 'allSpots' | 'spotIds' | 'active'>;

const FIELDS: { key: TextKey; label: string; fallback: string; type?: string; wide?: boolean }[] = [
  { key: 'title', label: 'admin.guestExperience.ads.fieldTitle', fallback: 'Title *', wide: true },
  {
    key: 'mediaUrl',
    label: 'admin.guestExperience.ads.fieldMedia',
    fallback: 'Image or video link *',
    wide: true,
  },
  {
    key: 'clickUrl',
    label: 'admin.guestExperience.ads.fieldClick',
    fallback: 'Link when tapped (optional)',
    wide: true,
  },
  {
    key: 'watchSeconds',
    label: 'admin.guestExperience.ads.fieldWatch',
    fallback: 'Seconds to watch *',
  },
  {
    key: 'freeMinutes',
    label: 'admin.guestExperience.ads.fieldMinutes',
    fallback: 'Free minutes given *',
  },
  {
    key: 'dailyCap',
    label: 'admin.guestExperience.ads.fieldCap',
    fallback: 'Times per guest per day *',
  },
  {
    key: 'priority',
    label: 'admin.guestExperience.ads.fieldPriority',
    fallback: 'Priority (0–100)',
  },
  {
    key: 'startsOn',
    label: 'admin.guestExperience.ads.fieldStarts',
    fallback: 'Starts on',
    type: 'date',
  },
  {
    key: 'endsOn',
    label: 'admin.guestExperience.ads.fieldEnds',
    fallback: 'Ends on',
    type: 'date',
  },
];

export function AdFormDialog({
  open,
  onOpenChange,
  ad,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  ad: AdCampaign | null;
}) {
  const { t, te } = useLocale();
  const save = useSaveAd();
  const spots = useGuestSpots();
  const [v, setV] = useState<AdFormValues>(() => adToForm(ad));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(adToForm(ad));
      setErrors({});
    }
  }, [open, ad]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = adSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await save.mutateAsync({ id: ad?.id, values: parsed.data });
      toast.success(
        ad
          ? t('admin.guestExperience.ads.updated', 'Campaign saved')
          : t('admin.guestExperience.ads.created', 'Campaign created'),
      );
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const toggleSpot = (id: number, on: boolean) =>
    setV((p) => ({
      ...p,
      spotIds: on ? [...new Set([...p.spotIds, id])] : p.spotIds.filter((s) => s !== id),
    }));

  const kinds = [
    { value: 'image', label: t('admin.guestExperience.ads.image', 'Image') },
    { value: 'video', label: t('admin.guestExperience.ads.video', 'Video') },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {ad
              ? t('admin.guestExperience.ads.editTitle', 'Edit ad campaign')
              : t('admin.guestExperience.ads.addTitle', 'New ad campaign')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="ad-kind">{t('admin.guestExperience.ads.fieldKind', 'Media')}</Label>
            <Select
              value={v.mediaKind}
              onValueChange={(x) =>
                setV((p) => ({ ...p, mediaKind: x === 'video' ? 'video' : 'image' }))
              }
              items={kinds}
            >
              <SelectTrigger id="ad-kind" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {kinds.map((k) => (
                  <SelectItem key={k.value} value={k.value}>
                    {k.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key} className={f.wide ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
                <Label htmlFor={`ad-${f.key}`}>{t(f.label, f.fallback)}</Label>
                <Input
                  id={`ad-${f.key}`}
                  type={f.type ?? 'text'}
                  inputMode={
                    ['watchSeconds', 'freeMinutes', 'dailyCap', 'priority'].includes(f.key)
                      ? 'numeric'
                      : undefined
                  }
                  value={v[f.key]}
                  onChange={(e) => setV((p) => ({ ...p, [f.key]: e.target.value }))}
                />
                {errors[f.key] ? (
                  <p className="text-destructive text-xs">{te(errors[f.key])}</p>
                ) : null}
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="ad-all">
                {t('admin.guestExperience.ads.fieldAllSpots', 'Show on every spot')}
              </Label>
              <Switch
                id="ad-all"
                checked={v.allSpots}
                onCheckedChange={(x) => setV((p) => ({ ...p, allSpots: x === true }))}
              />
            </div>
            {!v.allSpots ? (
              <div className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
                {(spots.data ?? []).map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={v.spotIds.includes(s.id)}
                      onCheckedChange={(x) => toggleSpot(s.id, x === true)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            ) : null}
            {errors.spotIds ? (
              <p className="text-destructive text-xs">{te(errors.spotIds)}</p>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="ad-active">
              {t('admin.guestExperience.ads.fieldActive', 'Running')}
            </Label>
            <Switch
              id="ad-active"
              checked={v.active}
              onCheckedChange={(x) => setV((p) => ({ ...p, active: x === true }))}
            />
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
