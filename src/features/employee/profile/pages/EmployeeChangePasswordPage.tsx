'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmployeePageShell } from '@/features/employee/shared';
import { useChangePassword } from '@/features/admin/profile/hooks/use-admin-profile';
import { changePasswordSchema, type ChangePasswordValues } from '@/features/admin/profile/schemas/profile.schema';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';

export function EmployeeChangePasswordPage() {
  const t = useTranslations();
  const changePassword = useChangePassword();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  });

  const onSubmit = async (values: ChangePasswordValues) => {
    try {
      await changePassword.mutateAsync(values);
      toast.success(t('employee.changePassword.success', 'Password updated successfully'));
      reset();
    } catch (err) {
      toast.error(errorMessage(err, t('employee.changePassword.error', 'Could not update password')));
    }
  };

  return (
    <EmployeePageShell
      title={t('employee.changePassword.title', 'Change password')}
      subtitle={t('employee.changePassword.subtitle', 'Update your account password to keep your access secure')}
      breadcrumbs={[
        { label: t('employee.common.breadcrumb', 'Employee'), href: '/employee/dashboard' },
        { label: t('employee.changePassword.breadcrumb', 'Change password') },
      ]}
    >
      <Card className="border-border/60 max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="text-primary h-4 w-4" />
            {t('employee.changePassword.cardTitle', 'Account security')}
          </CardTitle>
          <CardDescription>
            {t('employee.changePassword.cardDesc', 'Choose a strong password of at least 8 characters')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="emp-current-password">{t('employee.changePassword.current', 'Current password')}</Label>
              <div className="relative">
                <Input
                  id="emp-current-password"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('current')}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="text-muted-foreground hover:text-foreground absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-label={t('employee.changePassword.toggleCurrent', 'Toggle current password visibility')}
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.current && <p className="text-destructive text-xs">{errors.current.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="emp-next-password">{t('employee.changePassword.next', 'New password')}</Label>
              <div className="relative">
                <Input
                  id="emp-next-password"
                  type={showNext ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('next')}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowNext((v) => !v)}
                  className="text-muted-foreground hover:text-foreground absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-label={t('employee.changePassword.toggleNext', 'Toggle new password visibility')}
                >
                  {showNext ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.next && <p className="text-destructive text-xs">{errors.next.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="emp-confirm-password">{t('employee.changePassword.confirm', 'Confirm new password')}</Label>
              <div className="relative">
                <Input
                  id="emp-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('confirm')}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="text-muted-foreground hover:text-foreground absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-label={t('employee.changePassword.toggleConfirm', 'Toggle confirm password visibility')}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirm && <p className="text-destructive text-xs">{errors.confirm.message}</p>}
            </div>

            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending
                ? t('employee.changePassword.saving', 'Updating…')
                : t('employee.changePassword.submit', 'Update password')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </EmployeePageShell>
  );
}
