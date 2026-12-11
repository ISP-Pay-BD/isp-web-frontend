import { describe, expect, it } from 'vitest';
import { forScope } from '@/lib/permissions/pop-scope';

const held = { 'Pops.Edit': true, 'Sms.Send': true, 'Sms.Bulk': true, 'Customers.Delete': true, 'Dunning.Edit': true };

describe('forScope', () => {
  it('drops the ISP-level codes for a POP-bound login', () => {
    expect(forScope({ type: 'pop_subtree', pop_id: 3 }, held)).toEqual({
      'Sms.Bulk': true,
      'Customers.Delete': true,
      'Dunning.Edit': true,
    });
  });

  it('keeps everything for a tenant-wide login', () => {
    expect(forScope({ type: 'tenant' }, held)).toBe(held);
  });
});
