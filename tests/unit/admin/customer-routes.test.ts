import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customersApi } from '@/features/admin/customers/api/customers.api';
import { http } from '@/lib/api/client';

vi.mock('@/lib/api/client', async (original) => ({
  ...(await original<typeof import('@/lib/api/client')>()),
  http: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

/** The `/reseller/customers/{rid}/...` forms of these three are not registered in the backend (404). */
describe('customer routes the backend serves', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deletes, pings and moves routers on /customers', async () => {
    await customersApi.remove('12');
    await customersApi.ping('12');
    await customersApi.bulkUpdateRouter(['12', '13'], '4');

    expect(http.delete).toHaveBeenCalledWith('/v1/customers/12');
    expect(http.get).toHaveBeenCalledWith('/v1/customers/12/ping');
    expect(http.post).toHaveBeenCalledWith('/v1/customers/bulk-update-router', { ids: ['12', '13'], router_id: '4' });
  });
});
