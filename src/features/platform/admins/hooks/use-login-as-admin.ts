'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { transformBackendAuthUser } from '@/lib/api/adapters/auth.adapter';
import { startImpersonation } from '@/lib/auth/start-impersonation';
import { useTranslations } from '@/i18n/locale-context';

/** PHP `Admin::admin_login` — a short-lived session inside the admin's portal. */
export function useLoginAsAdmin(onSettled: () => void) {
  const t = useTranslations();
  const router = useRouter();
  return useMutation({
    mutationFn: async (admin: { id: string }) => {
      const result = await platformService.impersonateAdmin(admin.id);
      const user = transformBackendAuthUser({
        user_id: result.user_id,
        name: result.name,
        email: result.email,
        mobile: result.mobile,
        role: result.role,
        status: result.status,
        tenant_id: result.tenant_id ?? undefined,
        permissions: result.permissions,
      });
      return startImpersonation({ accessToken: result.access_token, displayName: user.name, returnTo: '/platform/admins', user });
    },
    onSuccess: (user) => {
      toast.success(t('platform.admins.list.signedInAs', 'Signed in as {name}', { name: user.name }));
      router.replace('/admin/dashboard');
    },
    onSettled,
  });
}
