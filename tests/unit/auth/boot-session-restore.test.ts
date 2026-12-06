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

import { apiClient, refreshClient, setMemoryAccessToken, getMemoryAccessToken, ensureAccessToken } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';
import { notificationService } from '@/lib/api/services/notification.service';

describe('QA2: boot session restore', () => {
  const assignSpy = vi.fn();
  let refreshPostSpy: ReturnType<typeof vi.spyOn>;
  let apiGetSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    setMemoryAccessToken(null);
    useAuthStore.setState({
      user: { id: 1, name: 'Admin', email: 'admin@test.com', role: 'admin', status: 'active' } as never,
      token: null,
      isAuthenticated: true,
      hasHydrated: true,
      authReady: false,
    });
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, pathname: '/admin/dashboard', assign: assignSpy },
    });
    assignSpy.mockClear();
  });

  afterEach(() => {
    refreshPostSpy?.mockRestore();
    apiGetSpy?.mockRestore();
  });

  it('runs boot refresh exactly once when no memory token exists and gates protected requests until resolved', async () => {
    refreshPostSpy = vi.spyOn(refreshClient, 'post').mockResolvedValue({
      data: { data: { access_token: 'restored-jwt-token' } },
    } as never);
    apiGetSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { data: { count: 3 } },
    } as never);

    // Before restoreSession settles, authReady is false so gated callers do not fire.
    expect(useAuthStore.getState().authReady).toBe(false);
    expect(apiGetSpy).not.toHaveBeenCalled();

    // Concurrent calls to ensureAccessToken / restoreSession share the single-flight refresh.
    const [ok1, ok2, tok] = await Promise.all([
      useAuthStore.getState().restoreSession(),
      useAuthStore.getState().restoreSession(),
      ensureAccessToken(),
    ]);

    expect(ok1).toBe(true);
    expect(ok2).toBe(true);
    expect(tok).toBe('restored-jwt-token');
    expect(refreshPostSpy).toHaveBeenCalledTimes(1);
    expect(getMemoryAccessToken()).toBe('restored-jwt-token');
    expect(useAuthStore.getState().authReady).toBe(true);

    // Now protected requests can fire with the restored token.
    const count = await notificationService.getUnreadCount();
    expect(count).toBe(3);
    expect(apiGetSpy).toHaveBeenCalledTimes(1);
  });

  it('redirects to /login?expired=1 on refresh failure without looping', async () => {
    refreshPostSpy = vi.spyOn(refreshClient, 'post').mockRejectedValue(new Error('Refresh expired'));

    const ok = await useAuthStore.getState().restoreSession();

    expect(ok).toBe(false);
    expect(refreshPostSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().authReady).toBe(false);
    expect(assignSpy).toHaveBeenCalledTimes(1);
    expect(assignSpy).toHaveBeenCalledWith(new URL('/login?expired=1', window.location.origin).href);
  });
});
