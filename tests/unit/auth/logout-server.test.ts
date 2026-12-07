import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.hoisted(() => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true });
});

import { apiClient, setMemoryAccessToken, getMemoryAccessToken } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';

/**
 * L1-1: "logout" used to only clear local state, leaving the 30-day HttpOnly
 * refresh cookie valid on the server. A user-initiated logout must call
 * `POST /v1/auth/logout` (which revokes the jti and clears the cookie); a
 * logout caused by an already-dead session must not.
 */
describe('L1-1: logout revokes the session server-side', () => {
  let postSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    setMemoryAccessToken('live-access-token');
    useAuthStore.setState({
      user: {
        id: 1,
        name: 'Admin',
        email: 'admin@test.com',
        role: 'admin',
        status: 'active',
      } as never,
      token: 'live-access-token',
      isAuthenticated: true,
      hasHydrated: true,
      authReady: true,
    });
    postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { success: true } } as never);
  });

  afterEach(() => {
    postSpy.mockRestore();
  });

  it('calls POST /v1/auth/logout with the current access token, then clears local state', () => {
    useAuthStore.getState().logout();

    expect(postSpy).toHaveBeenCalledTimes(1);
    const [url, , config] = postSpy.mock.calls[0] as [
      string,
      unknown,
      { headers?: Record<string, string> },
    ];
    expect(url).toBe('/v1/auth/logout');
    expect(config?.headers?.Authorization).toBe('Bearer live-access-token');
    expect(getMemoryAccessToken()).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('skips the server call when the session is already dead', () => {
    useAuthStore.getState().logout({ server: false });

    expect(postSpy).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
