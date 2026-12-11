import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, setMemoryAccessToken } from '@/lib/api/client';
import { fetchAccess, type AccessData } from '@/lib/api/services/access.service';
import { queryClient } from '@/lib/query-client';
import { useAccessStore } from '@/stores/access-store';
import { useAuthStore } from '@/stores/auth-store';

vi.mock('@/lib/api/services/access.service', () => ({ fetchAccess: vi.fn() }));
const fetchMock = vi.mocked(fetchAccess);

const access = (version: string, permissions: Record<string, boolean> = { 'Dashboard.View': true }): AccessData => ({
  version,
  portal: 'admin',
  user: { id: 1, name: 'Karim', role_label: 'Collector', tenant_id: 7 },
  scope: { type: 'tenant' },
  permissions,
  menu: [],
});

const store = () => useAccessStore.getState();

describe('access store', () => {
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();

  beforeEach(() => {
    store().reset();
    fetchMock.mockReset();
    invalidate.mockClear();
    vi.useRealTimers();
  });

  it('loads, then sends the known version and keeps the data on 304', async () => {
    fetchMock.mockResolvedValueOnce(access('v1')).mockResolvedValueOnce(null);
    await store().refresh();
    await store().refresh({ force: true });

    expect(fetchMock.mock.calls).toEqual([[null], ['v1']]);
    expect(store()).toMatchObject({ status: 'ready', version: 'v1', permissions: { 'Dashboard.View': true } });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('dedupes route/focus calls for 5 seconds', async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(null);
    fetchMock.mockResolvedValueOnce(access('v1'));
    await store().refresh();
    await store().refresh();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5001);
    await store().refresh();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('invalidates every query when the version changes', async () => {
    fetchMock.mockResolvedValueOnce(access('v1')).mockResolvedValueOnce(access('v2', {}));
    await store().refresh();
    await store().refresh({ force: true });

    expect(store().permissions).toEqual({});
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('asks again after the request in flight when forced', async () => {
    fetchMock.mockResolvedValueOnce(access('v1')).mockResolvedValueOnce(access('v2'));
    const first = store().refresh();
    await Promise.all([first, store().refresh({ force: true }), store().refresh({ force: true })]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(store().version).toBe('v2');
  });

  it('reports a failed first load, but keeps what it has when a re-check fails', async () => {
    fetchMock.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(access('v1')).mockRejectedValueOnce(new Error('down'));
    await store().refresh();
    expect(store().status).toBe('error');

    await store().refresh();
    await store().refresh({ force: true });
    expect(store()).toMatchObject({ status: 'ready', version: 'v1' });
  });

  it('drops the answer of the previous account', async () => {
    useAuthStore.setState({ user: { id: '1' } as never });
    let answer!: (d: AccessData) => void;
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const pending = store().refresh();

    useAuthStore.setState({ user: { id: '2' } as never });
    answer(access('v1'));
    await pending;

    expect(store()).toMatchObject({ status: 'idle', version: null, permissions: {} });
  });

  it('re-checks when an API call answers 403 PERMISSION_DENIED', async () => {
    fetchMock.mockResolvedValue(null);
    fetchMock.mockResolvedValueOnce(access('v1'));
    await store().refresh();
    setMemoryAccessToken('t');

    const refuse = (code: string) => async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('x', 'ERR_BAD_REQUEST', config, null, {
        status: 403,
        statusText: 'Forbidden',
        headers: {},
        config,
        data: { status: 'error', code, message: 'no' },
      });
    };
    await expect(apiClient.get('/v1/routers', { adapter: refuse('FORBIDDEN') })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await expect(apiClient.get('/v1/routers', { adapter: refuse('PERMISSION_DENIED') })).rejects.toMatchObject({
      code: 'PERMISSION_DENIED',
      status: 403,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(store().deniedCount).toBe(1);
  });
});

describe('access store, POP-bound login', () => {
  it('does not grant the ISP-level codes', async () => {
    store().reset();
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce({
      ...access('v9', { 'Pops.Delete': true, 'Customers.Delete': true }),
      scope: { type: 'pop_subtree', pop_id: 3 },
    });
    await store().refresh();

    expect(store().permissions).toEqual({ 'Customers.Delete': true });
  });
});
