'use client';

import { useState } from 'react';
import { useForm, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import type { PlatformAdminUser } from '@/features/platform/types';
import {
  adminCreateSchema,
  adminEditSchema,
  type AdminCreateValues,
  type AdminEditValues,
} from '../schemas/admin.schema';
import { useAdminDetails, useCreateAdmin, useTenantOptions, useUpdateAdmin } from '../hooks/use-admin-management';
import type { AdminDetails } from '../api/admins.api';

const selectCls = 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create */
  admin: Pick<PlatformAdminUser, 'id' | 'name'> | null;
}

export function AdminFormDialog({ open, onOpenChange, admin }: Props) {
  const { t } = useLocale();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {admin
              ? t('platform.admins.form.editTitle', 'Edit {name}', { name: admin.name })
              : t('platform.admins.form.newTitle', 'Add admin')}
          </DialogTitle>
          <DialogDescription>
            {admin
              ? t('platform.admins.form.editDesc', 'Leave the password blank to keep the current one.')
              : t('platform.admins.form.newDesc', 'Creates a tenant admin login for an existing portal.')}
          </DialogDescription>
        </DialogHeader>
        {open ? admin ? <EditForm admin={admin} onDone={() => onOpenChange(false)} /> : <CreateForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  const { te } = useLocale();
  return message ? <p className="text-destructive text-xs">{te(message)}</p> : null;
}

function CreateForm({ onDone }: { onDone: () => void }) {
  const { t } = useLocale();
  const [tenantSearch, setTenantSearch] = useState('');
  const tenants = useTenantOptions(tenantSearch);
  const create = useCreateAdmin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminCreateValues>({
    resolver: zodResolver(adminCreateSchema),
    defaultValues: { tenantId: '', name: '', email: '', username: '', password: '' },
  });

  const onSubmit = async (values: AdminCreateValues) => {
    try {
      await create.mutateAsync(values);
      toast.success(t('platform.admins.form.created', 'Admin created'));
      onDone();
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label htmlFor="adm-tenant-search">{t('platform.admins.form.portal', 'Portal *')}</Label>
        <Input
          id="adm-tenant-search"
          value={tenantSearch}
          onChange={(e) => setTenantSearch(e.target.value)}
          placeholder={t('platform.admins.form.portalSearch', 'Search portals by name or slug…')}
        />
        <select aria-label={t('platform.admins.form.portal', 'Portal *')} className={selectCls} {...register('tenantId')}>
          <option value="">
            {tenants.isLoading ? t('common.loading', 'Loading...') : t('platform.admins.form.pickPortal', 'Select a portal')}
          </option>
          {(tenants.data?.items ?? []).map((tn) => (
            <option key={tn.id} value={tn.id}>
              {tn.name} ({tn.slug})
            </option>
          ))}
        </select>
        <FieldError message={errors.tenantId?.message} />
      </div>
      <CommonFields register={register as unknown as UseFormRegister<CommonValues>} errors={errors} passwordHint={false} />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('platform.admins.form.saving', 'Saving…') : t('platform.admins.form.create', 'Create admin')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditForm({ admin, onDone }: { admin: Pick<PlatformAdminUser, 'id'>; onDone: () => void }) {
  const { t } = useLocale();
  const details = useAdminDetails(admin.id);
  // The list row has no address / area / auto-disconnect, so the form waits for the details.
  if (details.isLoading) return <p className="text-muted-foreground py-4 text-sm">{t('common.loading', 'Loading...')}</p>;
  if (!details.data) {
    return <p className="text-destructive py-4 text-sm">{t('platform.admins.details.loadFailed', 'Failed to load admin details')}</p>;
  }
  return <EditFields details={details.data} onDone={onDone} />;
}

function EditFields({ details, onDone }: { details: AdminDetails; onDone: () => void }) {
  const { t } = useLocale();
  const update = useUpdateAdmin();
  const a = details.admin;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminEditValues>({
    resolver: zodResolver(adminEditSchema),
    defaultValues: {
      name: a.name,
      email: a.email,
      username: a.username,
      mobile: a.mobile,
      address: a.address,
      areaId: a.areaId,
      autoDisconnect: a.autoDisconnect,
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: AdminEditValues) => {
    try {
      await update.mutateAsync({ id: a.id, values });
      toast.success(t('platform.admins.form.updated', 'Admin updated'));
      onDone();
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
      <CommonFields register={register as unknown as UseFormRegister<CommonValues>} errors={errors} passwordHint />
      <div className="space-y-1.5">
        <Label htmlFor="adm-confirm">{t('platform.admins.form.confirmPassword', 'Confirm new password')}</Label>
        <Input id="adm-confirm" type="password" autoComplete="new-password" {...register('confirmPassword')} />
        <FieldError message={errors.confirmPassword?.message} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="adm-mobile">{t('platform.admins.form.mobile', 'Mobile *')}</Label>
          <Input id="adm-mobile" inputMode="tel" {...register('mobile')} />
          <FieldError message={errors.mobile?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="adm-area">{t('platform.admins.form.area', 'Service area')}</Label>
          <select id="adm-area" className={selectCls} {...register('areaId')}>
            <option value="">{t('platform.admins.form.noArea', 'No area')}</option>
            {details.areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="adm-address">{t('platform.admins.form.address', 'Address *')}</Label>
        <Input id="adm-address" {...register('address')} />
        <FieldError message={errors.address?.message} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-primary h-4 w-4" {...register('autoDisconnect')} />
        {t('platform.admins.form.autoDisconnect', 'Auto disconnect')}
      </label>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('platform.admins.form.saving', 'Saving…') : t('common.save', 'Save')}
        </Button>
      </DialogFooter>
    </form>
  );
}

type CommonValues = Pick<AdminEditValues, 'name' | 'email' | 'username' | 'password'>;

function CommonFields({
  register: reg,
  errors,
  passwordHint,
}: {
  register: UseFormRegister<CommonValues>;
  errors: FieldErrors<CommonValues>;
  passwordHint: boolean;
}) {
  const { t } = useLocale();
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="adm-name">{t('platform.admins.form.name', 'Name *')}</Label>
        <Input id="adm-name" autoComplete="off" {...reg('name')} />
        <FieldError message={errors.name?.message} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="adm-email">{t('platform.admins.form.email', 'Email *')}</Label>
          <Input id="adm-email" type="email" autoComplete="off" {...reg('email')} />
          <FieldError message={errors.email?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="adm-username">{t('platform.admins.form.username', 'Username')}</Label>
          <Input id="adm-username" autoComplete="off" {...reg('username')} />
          <FieldError message={errors.username?.message} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="adm-password">
          {passwordHint
            ? t('platform.admins.form.newPassword', 'New password')
            : t('platform.admins.form.password', 'Password *')}
        </Label>
        <Input id="adm-password" type="password" autoComplete="new-password" {...reg('password')} />
        <FieldError message={errors.password?.message} />
      </div>
    </>
  );
}
