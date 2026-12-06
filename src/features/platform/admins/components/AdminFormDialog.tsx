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
import { useCreateAdmin, useTenantOptions, useUpdateAdmin } from '../hooks/use-admin-management';

const selectCls = 'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create */
  admin: PlatformAdminUser | null;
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

function EditForm({ admin, onDone }: { admin: PlatformAdminUser; onDone: () => void }) {
  const { t } = useLocale();
  const update = useUpdateAdmin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminEditValues>({
    resolver: zodResolver(adminEditSchema),
    defaultValues: { name: admin.name, email: admin.email, username: '', password: '' },
  });

  const onSubmit = async (values: AdminEditValues) => {
    try {
      await update.mutateAsync({ id: admin.id, values });
      toast.success(t('platform.admins.form.updated', 'Admin updated'));
      onDone();
    } catch (err) {
      handleApiError(err, setError);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
      <CommonFields register={register} errors={errors} passwordHint />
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
