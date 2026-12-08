'use client';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useTranslations } from '@/i18n/locale-context';
import type { useLoginAsAdmin } from '../hooks/use-login-as-admin';

export function LoginAsAdminDialog({
  target,
  login,
  onClose,
}: {
  target: { id: string; name: string } | null;
  login: ReturnType<typeof useLoginAsAdmin>;
  onClose: () => void;
}) {
  const t = useTranslations();
  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => !open && onClose()}
      title={target ? t('platform.admins.list.loginTitle', 'Login as {name}?', { name: target.name }) : t('platform.admins.list.loginAsAdmin', 'Login as admin')}
      description={t('platform.admins.list.loginDesc', "You will act inside this tenant's admin portal with a short-lived session (no refresh). Password, profile and payment-gateway changes are blocked, and the action is audit-logged. Your super-admin session ends — sign in again afterwards to return.")}
      confirmLabel={login.isPending ? t('platform.admins.list.signingIn', 'Signing in…') : t('platform.admins.list.loginAsAdmin', 'Login as admin')}
      onConfirm={() => target && login.mutate(target)}
    />
  );
}
