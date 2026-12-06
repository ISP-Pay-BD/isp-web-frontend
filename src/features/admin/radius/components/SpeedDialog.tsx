'use client';

import { useForm } from 'react-hook-form';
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
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { speedSchema, type SpeedFormValues } from '../schemas/radius.schema';
import { useChangeSpeed } from '../hooks/useRadius';
import { coaResultText } from './coa-text';

const PRESETS = [
  { minutes: 60, key: 'admin.radius.speed.oneHour', label: '1 hour' },
  { minutes: 1440, key: 'admin.radius.speed.oneDay', label: '1 day' },
  { minutes: 10080, key: 'admin.radius.speed.oneWeek', label: '1 week' },
  { minutes: 0, key: 'admin.radius.speed.untilChanged', label: 'Until changed' },
] as const;

/**
 * Change one customer's speed right now (CoA on every open session) and keep
 * it across reconnects for the chosen time — a boost, a temporary cap, a trial.
 */
export function SpeedDialog({
  open,
  onOpenChange,
  customerId,
  customerName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customerName: string;
}) {
  const { t, te } = useLocale();
  const change = useChangeSpeed();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SpeedFormValues>({
    resolver: zodResolver(speedSchema),
    defaultValues: { upload: '10M', download: '20M', minutes: 60, reason: '' },
  });
  const minutes = watch('minutes');

  const err = (key: keyof SpeedFormValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const onSubmit = async (values: SpeedFormValues) => {
    try {
      const res = await change.mutateAsync({ customerId, values });
      const text = coaResultText(res, t);
      if (res.result === 'ack' || res.result === 'no_session') toast.success(text);
      else toast.warning(text);
      onOpenChange(false);
    } catch (e) {
      handleApiError(e, setError);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            {t('admin.radius.speed.title', 'Change speed for {name}', { name: customerName })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.radius.speed.desc',
              'Applies now without dropping the connection, and stays after reconnects until the time runs out.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 py-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="upload">{t('admin.radius.speed.upload', 'Upload')}</Label>
              <Input
                id="upload"
                className="font-mono"
                aria-invalid={Boolean(errors.upload) || undefined}
                {...register('upload')}
              />
              {err('upload')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="download">{t('admin.radius.speed.download', 'Download')}</Label>
              <Input
                id="download"
                className="font-mono"
                aria-invalid={Boolean(errors.download) || undefined}
                {...register('download')}
              />
              {err('download')}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('admin.radius.speed.duration', 'For how long')}</Label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button
                  key={p.minutes}
                  type="button"
                  size="sm"
                  variant={minutes === p.minutes ? 'default' : 'outline'}
                  onClick={() => setValue('minutes', p.minutes, { shouldValidate: true })}
                >
                  {t(p.key, p.label)}
                </Button>
              ))}
            </div>
            {err('minutes')}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reason">{t('admin.radius.speed.reason', 'Reason')}</Label>
            <Input
              id="reason"
              placeholder={t('admin.radius.speed.reasonHint', 'e.g. Eid boost')}
              {...register('reason')}
            />
            {err('reason')}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t('admin.radius.saving', 'Saving...')
                : t('admin.radius.speed.apply', 'Apply now')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
