import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AxiosError, AxiosHeaders } from 'axios';
import {
  ApiError,
  apiClient,
  getMemoryAccessToken,
  http,
  refreshClient,
  registerAuthHandlers,
  setMemoryAccessToken,
} from '@/lib/api/client';

/**
 * Response-interceptor path of `client.ts`: a request sent WITH a token gets a 401 →
 * one single-flight refresh → the original request is retried once with the new token.
 * If the refresh fails the session expires; a second 401 never loops.
 * (The no-token-in-memory request-interceptor path is in client-refresh.test.ts.)
 */
const ok = (config: InternalAxiosRequestConfig, data: unknown): AxiosResponse => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: new AxiosHeaders(),
  config,
});

const fail = (
  status: number,
  config: InternalAxiosRequestConfig,
  data: unknown = { message: 'Unauthorized' },
) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
    data,
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
    config,
  });

describe('apiClient 401 → refresh → retry', () => {
  let originalAdapter: AxiosAdapter | undefined;
  let originalRefreshAdapter: AxiosAdapter | undefined;
  const onSessionExpired = vi.fn();
  const onTokenRefreshed = vi.fn();

  const use = (adapter: AxiosAdapter) => {
    apiClient.defaults.adapter = adapter;
    refreshClient.defaults.adapter = adapter;
  };

  beforeEach(() => {
    originalAdapter = apiClient.defaults.adapter as AxiosAdapter | undefined;
    originalRefreshAdapter = refreshClient.defaults.adapter as AxiosAdapter | undefined;
    onSessionExpired.mockReset();
    onTokenRefreshed.mockReset();
    registerAuthHandlers({ onSessionExpired, onTokenRefreshed });
    setMemoryAccessToken('stale-token');
  });

  afterEach(() => {
    if (originalAdapter !== undefined) apiClient.defaults.adapter = originalAdapter;
    if (originalRefreshAdapter !== undefined)
      refreshClient.defaults.adapter = originalRefreshAdapter;
    setMemoryAccessToken(null);
    registerAuthHandlers({ onSessionExpired: () => {}, onTokenRefreshed: () => {} });
  });

  it('refreshes once and retries the request with the new token', async () => {
    const seen: string[] = [];
    let refreshCalls = 0;
    use(async (config) => {
      const url = config.url ?? '';
      if (url.includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        return ok(config, { data: { access_token: 'new-token' } });
      }
      seen.push(String(config.headers.Authorization));
      if (config.headers.Authorization === 'Bearer stale-token') throw fail(401, config);
      return ok(config, { data: { id: 7 } });
    });

    await expect(http.get<{ id: number }>('/v1/admin/profile')).resolves.toEqual({ id: 7 });
    expect(seen).toEqual(['Bearer stale-token', 'Bearer new-token']);
    expect(refreshCalls).toBe(1);
    expect(getMemoryAccessToken()).toBe('new-token');
    expect(onTokenRefreshed).toHaveBeenCalledWith('new-token');
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('shares one refresh between concurrent 401s', async () => {
    let refreshCalls = 0;
    use(async (config) => {
      if ((config.url ?? '').includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 5));
        return ok(config, { data: { access_token: 'new-token' } });
      }
      if (config.headers.Authorization === 'Bearer stale-token') throw fail(401, config);
      return ok(config, { data: config.url });
    });

    const results = await Promise.all([http.get('/v1/a'), http.get('/v1/b'), http.get('/v1/c')]);
    expect(results).toEqual(['/v1/a', '/v1/b', '/v1/c']);
    expect(refreshCalls).toBe(1);
  });

  it('expires the session when the refresh fails', async () => {
    let protectedCalls = 0;
    use(async (config) => {
      if ((config.url ?? '').includes('/v1/auth/refresh')) throw fail(401, config);
      protectedCalls += 1;
      throw fail(401, config);
    });

    const err = await http.get('/v1/admin/profile').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Your session has expired. Please sign in again.',
    });
    expect(protectedCalls).toBe(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('expires the session when the refresh returns no access token', async () => {
    use(async (config) => {
      if ((config.url ?? '').includes('/v1/auth/refresh')) return ok(config, { data: {} });
      throw fail(401, config);
    });

    await expect(http.get('/v1/admin/profile')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(getMemoryAccessToken()).toBe('stale-token');
  });

  it('does not loop when the retried request is still 401', async () => {
    let protectedCalls = 0;
    let refreshCalls = 0;
    use(async (config) => {
      if ((config.url ?? '').includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        return ok(config, { data: { access_token: 'new-token' } });
      }
      protectedCalls += 1;
      throw fail(401, config, { error: { code: 'FORBIDDEN_SCOPE', message: 'Still not allowed' } });
    });

    await expect(http.get('/v1/admin/profile')).rejects.toMatchObject({
      status: 401,
      code: 'FORBIDDEN_SCOPE',
      message: 'Still not allowed',
    });
    expect(protectedCalls).toBe(2);
    expect(refreshCalls).toBe(1);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('never refreshes for a 401 from a public auth endpoint (wrong password)', async () => {
    let refreshCalls = 0;
    use(async (config) => {
      if ((config.url ?? '').includes('/v1/auth/refresh')) {
        refreshCalls += 1;
        return ok(config, { data: { access_token: 'x' } });
      }
      throw fail(401, config, { message: 'Invalid credentials' });
    });

    await expect(
      http.post('/v1/auth/login', { username: 'a', password: 'b' }),
    ).rejects.toMatchObject({
      status: 401,
      message: 'Invalid credentials',
    });
    expect(refreshCalls).toBe(0);
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('passes non-401 errors through as a normalised ApiError', async () => {
    use(async (config) => {
      throw fail(422, config, {
        error: { code: 'VALIDATION', message: 'Bad input', details: { amount: ['Too small'] } },
      });
    });

    await expect(http.get('/v1/admin/profile')).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION',
      message: 'Bad input',
      details: { amount: ['Too small'] },
    });
  });
});
