import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError, AxiosHeaders } from 'axios';
import {
  apiClient,
  refreshClient,
  registerAuthHandlers,
  setMemoryAccessToken,
  getMemoryAccessToken,
} from '@/lib/api/client';

function makeAxiosError(status: number, config: InternalAxiosRequestConfig): AxiosError {
  const response: AxiosResponse = {
    data: { message: 'Unauthorized' },
    status,
    statusText: 'Unauthorized',
    headers: new AxiosHeaders(),
    config,
  };
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);
}

describe('apiClient 401 refresh behavior (R-1)', () => {
  let originalAdapter: AxiosAdapter | undefined;
  let originalRefreshAdapter: AxiosAdapter | undefined;

  beforeEach(() => {
    originalAdapter = apiClient.defaults.adapter as AxiosAdapter | undefined;
    originalRefreshAdapter = refreshClient.defaults.adapter as AxiosAdapter | undefined;
    setMemoryAccessToken(null);
    registerAuthHandlers({ onSessionExpired: () => {}, onTokenRefreshed: () => {} });
  });

  afterEach(() => {
    if (originalAdapter !== undefined) {
      apiClient.defaults.adapter = originalAdapter;
    }
    if (originalRefreshAdapter !== undefined) {
      refreshClient.defaults.adapter = originalRefreshAdapter;
    }
    setMemoryAccessToken(null);
    registerAuthHandlers({ onSessionExpired: () => {}, onTokenRefreshed: () => {} });
    vi.restoreAllMocks();
  });

  it('waits for one single-flight /auth/refresh before sending a protected GET when memory token is empty', async () => {
    let refreshCalls = 0;
    let protectedCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        return {
          data: { data: { access_token: 'fresh-access-token' } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      if (url.includes('/v1/admin/profile')) {
        protectedCalls += 1;
        expect(config.headers.Authorization).toBe('Bearer fresh-access-token');
        return {
          data: { data: { id: 1, name: 'Admin' } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;

    expect(getMemoryAccessToken()).toBeNull();
    const [res1, res2] = await Promise.all([
      apiClient.get('/v1/admin/profile'),
      apiClient.get('/v1/admin/profile'),
    ]);
    expect(res1.data.data).toEqual({ id: 1, name: 'Admin' });
    expect(res2.data.data).toEqual({ id: 1, name: 'Admin' });
    expect(refreshCalls).toBe(1);
    expect(protectedCalls).toBe(2);
    expect(getMemoryAccessToken()).toBe('fresh-access-token');
  });

  it('sends public GET immediately without refreshing when memory token is empty', async () => {
    let refreshCalls = 0;
    let publicCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        throw new Error('Refresh should not be called for public requests');
      }
      if (url.includes('/v1/public/stats')) {
        publicCalls += 1;
        expect(config.headers.Authorization).toBeUndefined();
        return {
          data: { data: { isps: 10 } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;

    expect(getMemoryAccessToken()).toBeNull();
    const res = await apiClient.get('/v1/public/stats');
    expect(res.data.data).toEqual({ isps: 10 });
    expect(refreshCalls).toBe(0);
    expect(publicCalls).toBe(1);
  });

  it('logs out via onSessionExpired and rejects with 401 ApiError without looping when /auth/refresh fails', async () => {
    let refreshCalls = 0;
    let protectedCalls = 0;
    const onSessionExpired = vi.fn();
    registerAuthHandlers({ onSessionExpired, onTokenRefreshed: () => {} });

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        throw makeAxiosError(401, config);
      }
      if (url.includes('/v1/admin/profile')) {
        protectedCalls += 1;
        throw makeAxiosError(401, config);
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;

    await expect(apiClient.get('/v1/admin/profile')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(refreshCalls).toBe(1);
    expect(protectedCalls).toBe(0);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('logged-out store + GET /common/referral/validate/x is sent immediately, no refresh, no redirect', async () => {
    let refreshCalls = 0;
    let commonCalls = 0;
    const onSessionExpired = vi.fn();
    registerAuthHandlers({
      isAuthenticated: () => false,
      onSessionExpired,
      onTokenRefreshed: () => {},
    });

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        throw makeAxiosError(401, config);
      }
      if (url.includes('/common/referral/validate/x')) {
        commonCalls += 1;
        expect(config.headers?.Authorization).toBeUndefined();
        return {
          data: { data: { valid: true } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;

    const res = await apiClient.get('/common/referral/validate/x');
    expect(res.data).toEqual({ data: { valid: true } });
    expect(refreshCalls).toBe(0);
    expect(commonCalls).toBe(1);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('waits for /v1/auth/refresh before sending /v1/auth/me when memory token is empty', async () => {
    let refreshCalls = 0;
    let meCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        return {
          data: { data: { access_token: 'boot-token' } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      if (url.includes('/v1/auth/me')) {
        meCalls += 1;
        expect(config.headers.Authorization).toBe('Bearer boot-token');
        return {
          data: { data: { id: 42, role: 'employee' } },
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;

    const res = await apiClient.get('/v1/auth/me');
    expect(res.data.data).toEqual({ id: 42, role: 'employee' });
    expect(refreshCalls).toBe(1);
    expect(meCalls).toBe(1);
    expect(getMemoryAccessToken()).toBe('boot-token');
  });
});
