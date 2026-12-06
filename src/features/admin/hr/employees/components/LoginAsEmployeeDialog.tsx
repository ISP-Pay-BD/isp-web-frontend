'use client';

import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared';
import { hrService } from '@/lib/api/services/employee.service';
import { startImpersonation } from '@/lib/auth/start-impersonation';
import { useTranslations } from '@/i18n/locale-context';

/** Access token + display name from the flattened `/impersonate` LoginData. */
export function readImpersonation(raw: Record<string, unknown> | null | undefined, fallbackName: string) {
  const token = typeof raw?.access_token === 'string' ? raw.access_token : '';
  const name =
    (typeof raw?.name === 'string' && raw.name) || (typeof raw?.user_name === 'string' && raw.user_name) || fallbackName;
  return { token, name };
}

/**
 * Admin "Login as employee" (PHP `Employee::employee_login`) — POST /v1/employees/{id}/impersonate
 * issues a short-lived, audit-logged session; the shared impersonation module swaps the session and
 * keeps the admin's own one for "Return".
 */
export function LoginAsEmployeeDialog({ employee, onClose }: { employee: { id: string; name: string } | null; onClose: () => void }) {
  const t = useTranslations();
  const router = useRouter();

  const login = useMutation({
    mutationFn: async (target: { id: string; name: string }) => {
      const { token, name } = readImpersonation(await hrService.impersonateEmployee(target.id), target.name);
      if (!token) throw new Error(t('admin.hr.loginAs.noToken', 'The server did not return a session for this employee.'));
      return startImpersonation({ accessToken: token, displayName: name, returnTo: '/admin/hr/employees' });
    },
    onSuccess: (user) => {
      toast.success(t('admin.hr.loginAs.signedIn', 'Signed in as {name}', { name: user.name }));
      onClose();
      router.replace('/employee/dashboard');
    },
  });

  return (
    <ConfirmDialog
      open={Boolean(employee)}
      onOpenChange={(open) => !open && onClose()}
      title={t('admin.hr.loginAs.title', 'Log in as {name}?', { name: employee?.name ?? '' })}
      description={t(
        'admin.hr.loginAs.desc',
        "You will act inside this employee's portal with a short-lived session. The login is recorded in the audit log. Use “Return” in the banner to come back to your account.",
      )}
      confirmLabel={login.isPending ? t('admin.hr.loginAs.signingIn', 'Signing in…') : t('admin.hr.loginAs.confirm', 'Log in as employee')}
      onConfirm={() => employee && !login.isPending && login.mutate(employee)}
    />
  );
}
