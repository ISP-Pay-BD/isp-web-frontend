import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { isTransientRefreshFailure } from '@/lib/api/client';

function axiosErr(status?: number): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(
    'fail',
    status ? String(status) : 'ERR_NETWORK',
    config,
    undefined,
    status ? ({ status, statusText: '', data: {}, headers: {}, config } as never) : undefined,
  );
}

/** L1-10: only a real rejection of the refresh token may end the session. */
describe('L1-10: refresh failure classification', () => {
  it('treats 429, 5xx and network failures as transient', () => {
    expect(isTransientRefreshFailure(axiosErr(429))).toBe(true);
    expect(isTransientRefreshFailure(axiosErr(503))).toBe(true);
    expect(isTransientRefreshFailure(axiosErr())).toBe(true);
  });

  it('treats 401/403 and non-HTTP errors as a dead session', () => {
    expect(isTransientRefreshFailure(axiosErr(401))).toBe(false);
    expect(isTransientRefreshFailure(axiosErr(403))).toBe(false);
    expect(isTransientRefreshFailure(new Error('Session expired'))).toBe(false);
  });
});
