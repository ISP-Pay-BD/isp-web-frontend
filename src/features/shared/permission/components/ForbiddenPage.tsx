'use client';

import Link from 'next/link';
import { ShieldOff, ArrowLeft, LogIn, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { ROLE_HOME } from '@/lib/auth/route-access';
import { useTranslations } from '@/i18n/locale-context';

export function ForbiddenPage() {
  const t = useTranslations();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const home = user ? (ROLE_HOME[user.role] ?? '/login') : '/login';

  return (
    <div className="bg-background flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="border-destructive/20 bg-destructive/5 text-destructive mb-6 flex h-14 w-14 items-center justify-center rounded-lg border shadow-[var(--shadow-xs)]">
        <ShieldOff className="h-6 w-6" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">{t('shared.permission.forbidden.title', 'Access denied')}</h1>
      <p className="text-muted-foreground mt-3 max-w-md text-sm leading-relaxed">
        {t(
          'shared.permission.forbidden.description',
          "You don't have permission to view this page. Contact your administrator if you believe this is a mistake.",
        )}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" render={<Link href={home} />}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {user
            ? t('shared.permission.forbidden.goDashboard', 'Go to dashboard')
            : t('shared.permission.forbidden.backHome', 'Back home')}
        </Button>
        {!user ? (
          <Button render={<Link href="/login" />}>
            <LogIn className="mr-2 h-4 w-4" />
            {t('shared.permission.forbidden.signIn', 'Sign in')}
          </Button>
        ) : (
          // An account with no permission at all is also refused its dashboard: leave a way out.
          <Button
            variant="outline"
            onClick={() => {
              logout();
              router.push('/login');
            }}
          >
            <LogOut className="mr-2 h-4 w-4" />
            {t('common.header.logout', 'Log out')}
          </Button>
        )}
      </div>
    </div>
  );
}
