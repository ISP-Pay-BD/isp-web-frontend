'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Wand2 } from 'lucide-react';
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
import { nasSchema, type NasFormValues } from '../schemas/radius.schema';
import { useSaveNas } from '../hooks/useRadius';
import type { Nas } from '../types';

const NO_ROUTER = 'none';

function toForm(n: Nas | null): NasFormValues {
  return {
    routerId: n?.routerId ? String(n.routerId) : '',
    nasname: n?.nasname ?? '',
    shortname: n?.shortname ?? '',
    secret: '',
    coaPort: n?.coaPort ?? 3799,
    description: n?.description ?? '',
    status: n?.status === 'disabled' ? 'disabled' : 'active',
  };
}

/** 24 random characters from an unambiguous alphabet. */
function randomSecret(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export function NasFormDialog({
  open,
  onOpenChange,
  nas,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nas: Nas | null;
}) {
  const { t, te } = useLocale();
  const editing = Boolean(nas);
  const save = useSaveNas();
  const routers = useRouterOptions();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NasFormValues>({
    resolver: zodResolver(nasSchema(editing)),
    values: toForm(nas),
  });

  const err = (key: keyof NasFormValues) => {
    const m = errors[key]?.message;
    return typeof m === 'string' ? <p className="text-destructive text-xs">{te(m)}</p> : null;
  };

  const onSubmit = async (values: NasFormValues) => {
    try {
      await save.mutateAsync({ id: nas?.id, values });
      toast.success(
        editing
          ? t('admin.radius.nas.updated', 'NAS updated')
          : t('admin.radius.nas.created', 'NAS added'),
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
            {editing
              ? t('admin.radius.nas.editTitle', 'Edit NAS')
              : t('admin.radius.nas.addTitle', 'Add NAS')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.radius.nas.formHint',
              'A NAS is a router that asks this RADIUS server who may log in. Use the address its RADIUS packets come from.',
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="nasname">{t('admin.radius.nas.fieldIp', 'Router IP *')}</Label>
              <Input
                id="nasname"
                inputMode="decimal"
                placeholder="103.12.34.56"
                className="font-mono"
                aria-invalid={Boolean(errors.nasname) || undefined}
                {...register('nasname')}
              />
              {err('nasname')}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shortname">{t('admin.radius.nas.fieldName', 'Short name')}</Label>
              <Input id="shortname" placeholder="core-1" {...register('shortname')} />
              {err('shortname')}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="secret">
              {editing
                ? t('admin.radius.nas.fieldSecretEdit', 'New shared secret (empty = keep)')
                : t('admin.radius.nas.fieldSecret', 'Shared secret *')}
            </Label>
            <div className="flex gap-2">
              <Input
                id="secret"
                autoComplete="off"
                className="font-mono"
                aria-invalid={Boolean(errors.secret) || undefined}
                {...register('secret')}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setValue('secret', randomSecret(), { shouldValidate: true })}
              >
                <Wand2 className="mr-1.5 h-4 w-4" />
                {t('admin.radius.nas.generate', 'Generate')}
              </Button>
            </div>
            {err('secret')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="routerId">{t('admin.radius.nas.fieldRouter', 'Linked router')}</Label>
              <Controller
                control={control}
                name="routerId"
                render={({ field }) => (
                  <Select
                    value={field.value || NO_ROUTER}
                    onValueChange={(v) => field.onChange(v && v !== NO_ROUTER ? String(v) : '')}
                  >
                    <SelectTrigger id="routerId">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_ROUTER}>
                        {t('admin.radius.nas.noRouter', 'Not linked')}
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
              <p className="text-muted-foreground text-xs">
                {t('admin.radius.nas.routerHint', 'Link it to configure the router from here.')}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coaPort">{t('admin.radius.nas.fieldCoaPort', 'CoA port')}</Label>
              <Input
                id="coaPort"
                type="number"
                className="font-mono"
                aria-invalid={Boolean(errors.coaPort) || undefined}
                {...register('coaPort', { valueAsNumber: true })}
              />
              {err('coaPort')}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">
              {t('admin.radius.nas.fieldDescription', 'Description')}
            </Label>
            <Input id="description" {...register('description')} />
            {err('description')}
          </div>

          {editing ? (
            <div className="space-y-1.5">
              <Label htmlFor="status">{t('admin.radius.nas.fieldStatus', 'Status')}</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">
                        {t('admin.radius.nas.active', 'Active')}
                      </SelectItem>
                      <SelectItem value="disabled">
                        {t('admin.radius.nas.disabled', 'Disabled')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          ) : null}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('admin.radius.saving', 'Saving...') : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
