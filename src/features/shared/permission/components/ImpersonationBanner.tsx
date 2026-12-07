'use client';

import { useState, useSyncExternalStore } from 'react';
import { Loader2, UserRoundCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { http, setMemoryAccessToken } from '@/lib/api/client';
import { setAuthCookie } from '@/lib/auth/session-cookie';
import { clearParkedSession, readParkedSession, subscribeImpersonation } from '@/lib/auth/impersonation';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';
import { useTranslations } from '@/i18n/locale-context';

/** Shown while an admin is acting as another account ("Log in as" a tenant admin or POP). */
export function ImpersonationBanner() {
  const t = useTranslations();
  const parked = useSyncExternalStore(subscribeImpersonation, readParkedSession, () => null);
  const [returning, setReturning] = useState(false);

  if (!parked) return null;

  const returnToSuperAdmin = async () => {
    setReturning(true);
    // L1-35: the end call ends the server-side impersonation session and
    // answers with fresh tokens for the original account (refresh cookie set
    // by the server). Use those; never fall back silently.
    let fresh: string | undefined;
    try {
      // LoginData flattens the token bundle: `data.access_token`.
      const data = await http.post<{ access_token?: string; tokens?: { access_token?: string } }>(
        '/v1/auth/impersonation/end',
        {},
      );
      fresh = data?.access_token ?? data?.tokens?.access_token;
    } catch {
      fresh = undefined;
    }
    clearParkedSession();
    queryClient.clear();
    if (!fresh) {
      // The session could not be handed back (e.g. the impersonation already
      // expired). Say so and make the admin sign in again rather than restoring
      // a parked token.
      toast.error(
        t(
          'shared.permission.impersonation.returnFailed',
          'Could not return to your account. Please sign in again.',
        ),
      );
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return;
    }
    setMemoryAccessToken(fresh);
    useAuthStore.setState({ user: parked.user, token: fresh, isAuthenticated: true, authReady: true });
    setAuthCookie({ userId: parked.user.id, role: parked.user.role, status: parked.user.status });
    window.location.href = parked.returnTo ?? '/platform/admins';
  };

  const [signedInBefore, signedInAfter = ''] = t(
    'shared.permission.impersonation.signedInAs',
    'You are signed in as {name} (“Log in as”).',
    { name: '{name}' },
  ).split('{name}');

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
      <span className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
        <UserRoundCheck className="h-4 w-4" aria-hidden />
        {signedInBefore}
        <strong>{parked.impersonatedName}</strong>
        {signedInAfter}
      </span>
      <Button size="sm" variant="outline" onClick={returnToSuperAdmin} disabled={returning}>
        {returning ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
        {t('shared.permission.impersonation.return', 'Return to my account')}
      </Button>
    </div>
  );
}
