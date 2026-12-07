import type { User } from '@/types/auth';
import { authService } from '@/lib/api/services/auth.service';
import { setMemoryAccessToken } from '@/lib/api/client';
import { setAuthCookie } from '@/lib/auth/session-cookie';
import { parkImpersonatorSession } from '@/lib/auth/impersonation';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';

const REFRESH_STORAGE_KEY = 'isp_refresh_token';

export interface StartImpersonationOptions {
  /** Short-lived access token issued by an `/impersonate` endpoint (no refresh token). */
  accessToken: string;
  /** Shown in the "Return" banner. */
  displayName: string;
  /** Where "Return" lands. */
  returnTo: string;
  /** Skip the `/auth/me` round trip when the endpoint already returned the user. */
  user?: User;
}

/**
 * The single place that swaps the browser session to an impersonated one (FS-1).
 * Parks the current session in this tab (sessionStorage) for "Return", drops the
 * refresh token so an expired impersonation ends instead of silently refreshing
 * back to the original account, clears cached queries and loads the new user.
 */
export async function startImpersonation({ accessToken, displayName, returnTo, user }: StartImpersonationOptions): Promise<User> {
  const original = useAuthStore.getState();
  if (!original.user || !original.token) throw new Error('Not signed in');

  // L1-16: park only the identity needed to draw the banner — never the
  // admin's access/refresh token (sessionStorage is readable by any XSS).
  // "Return" gets fresh admin tokens from `/v1/auth/impersonation/end`.
  parkImpersonatorSession({ user: original.user, impersonatedName: displayName, returnTo });
  try {
    localStorage.removeItem(REFRESH_STORAGE_KEY);
  } catch {
    /* storage unavailable — the session still switches */
  }

  queryClient.clear();
  // Requests read the in-memory token, so the swap must happen there too.
  setMemoryAccessToken(accessToken);
  useAuthStore.setState({ token: accessToken });
  const next = user ?? (await authService.me());
  useAuthStore.setState({ user: next, token: accessToken, isAuthenticated: true });
  setAuthCookie({ userId: next.id, role: next.role, status: next.status });
  return next;
}
