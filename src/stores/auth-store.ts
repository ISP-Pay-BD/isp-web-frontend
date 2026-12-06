'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '@/types/auth';
import { clearAuthCookie, setAuthCookie } from '@/lib/auth/session-cookie';
import {
  ensureAccessToken,
  getMemoryAccessToken,
  registerAuthHandlers,
  setMemoryAccessToken,
} from '@/lib/api/client';
import { queryClient } from '@/lib/query-client';

import { authService } from '@/lib/api/services/auth.service';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  /** False until zustand persist rehydrates from localStorage */
  hasHydrated: boolean;
  /** True once an in-memory access token is confirmed (login or boot refresh). */
  authReady: boolean;
  setHasHydrated: (value: boolean) => void;
  restoreSession: () => Promise<boolean>;
  login: (email: string, password?: string, otp?: string, tenantSlug?: string) => Promise<User>;
  logout: () => void;
  syncSessionCookie: () => void;
  role: () => UserRole | null;
}

/**
 * Full page load of the login page (not a client-side route change), so every in-memory
 * session cache is dropped. Same navigation as `location.assign('/login?expired=1')`; the URL is
 * made absolute against the current origin because this runs outside React (no router here).
 */
function hardRedirectToExpiredLogin(): void {
  window.location.assign(new URL('/login?expired=1', window.location.origin).href);
}

/**
 * Start logged-out. Never seed a user here — that caused the admin sidebar
 * to flash the wrong nav on every hard refresh before rehydration finished.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      hasHydrated: false,
      authReady: false,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      restoreSession: async () => {
        const existing = getMemoryAccessToken();
        if (existing) {
          set({ token: existing, authReady: true });
          return true;
        }
        try {
          const token = await ensureAccessToken();
          set({ token, authReady: true });
          return true;
        } catch {
          get().logout();
          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
            hardRedirectToExpiredLogin();
          }
          return false;
        }
      },

      login: async (email, password = '', otp, tenantSlug) => {
        const response = await authService.login({
          email,
          password,
          ...(otp ? { otp } : {}),
          ...(tenantSlug ? { tenant_slug: tenantSlug } : {}),
        });
        // A previous account's cached lists must never leak into this session.
        queryClient.clear();
        setMemoryAccessToken(response.token);
        set({
          user: response.user,
          token: response.token,
          isAuthenticated: true,
          authReady: true,
        });
        setAuthCookie({
          userId: response.user.id,
          role: response.user.role,
          status: response.user.status,
        });
        return response.user;
      },

      logout: () => {
        authService.logout().catch(() => {});
        setMemoryAccessToken(null);
        set({ user: null, token: null, isAuthenticated: false, authReady: false });
        queryClient.clear();
        clearAuthCookie();
      },

      syncSessionCookie: () => {
        const user = get().user;
        if (user) {
          setAuthCookie({
            userId: user.id,
            role: user.role,
            status: user.status,
          });
        } else {
          clearAuthCookie();
        }
      },

      role: () => get().user?.role ?? null,
    }),
    {
      name: 'isp-auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Auth rehydration failed', error);
        }
        // state has setHasHydrated — use it directly instead of referencing
        // the module-level useAuthStore which isn't assigned yet at this point.
        state?.setHasHydrated(true);
        state?.syncSessionCookie();
      },
    },
  ),
);

// The HTTP client refreshes tokens and detects dead sessions; keep the store in sync.
registerAuthHandlers({
  isAuthenticated: () => useAuthStore.getState().isAuthenticated,
  onTokenRefreshed: (token) => useAuthStore.setState({ token }),
  onSessionExpired: () => {
    useAuthStore.getState().logout();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      hardRedirectToExpiredLogin();
    }
  },
});
