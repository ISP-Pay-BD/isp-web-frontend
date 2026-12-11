import { afterEach, describe, expect, it, vi } from 'vitest';
import { customersApi } from '@/features/admin/customers/api/customers.api';
import { http } from '@/lib/api/client';

const handoff = { temp_token: 'abcdefgh', mapping: { name: 0 } };

afterEach(() => vi.restoreAllMocks());

describe('customer import (L3-6)', () => {
  it('commits the previewed rows through bulk-import in chunks of 500', async () => {
    const post = vi.spyOn(http, 'post').mockResolvedValue({ rolled_back: false, imported: 500, failed: 0, results: [] });
    await customersApi.importWizard(handoff, 501);
    expect(post.mock.calls.map((c) => [c[0], c[1]])).toEqual([
      ['/v1/customers/bulk-import', { wizard: { ...handoff, offset: 0, limit: 500 } }],
      ['/v1/customers/bulk-import', { wizard: { ...handoff, offset: 500, limit: 500 } }],
    ]);
  });

  it('stops at a rolled-back chunk and numbers its errors', async () => {
    const post = vi.spyOn(http, 'post').mockResolvedValue({
      rolled_back: true,
      imported: 0,
      failed: 500,
      results: [{ row_index: 2, error: 'duplicate mobile' }],
    });
    const res = await customersApi.importWizard(handoff, 900);
    expect(post).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ imported: 0, stopped: true, errors: [{ row: 3, message: 'duplicate mobile' }] });
  });
});
