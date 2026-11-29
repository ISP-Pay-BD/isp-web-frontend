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

  it('triggers exactly one /auth/refresh when memory token is empty and retries the original request', async () => {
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
        if (protectedCalls === 1) {
          throw makeAxiosError(401, config);
        }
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
    const res = await apiClient.get('/v1/admin/profile');
    expect(res.data.data).toEqual({ id: 1, name: 'Admin' });
    expect(refreshCalls).toBe(1);
    expect(protectedCalls).toBe(2);
    expect(getMemoryAccessToken()).toBe('fresh-access-token');
  });

  it('logs out via onSessionExpired and does not loop when /auth/refresh returns 401', async () => {
    let refreshCalls = 0;
    const onSessionExpired = vi.fn();
    registerAuthHandlers({ onSessionExpired, onTokenRefreshed: () => {} });

    const adapter: AxiosAdapter = async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        throw makeAxiosError(401, config);
      }
      if (url.includes('/v1/admin/profile')) {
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
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });
});
