import { describe, expect, it } from 'vitest';
import { extendExpiry } from '@/features/admin/customer-billing/components/RenewSubscriptionCard';

// L2-42: "today" is the Asia/Dhaka day, not the browser's local day.
describe('extendExpiry', () => {
  it('uses the Dhaka calendar day near midnight UTC', () => {
    // 2026-03-01 20:30 UTC is already 2026-03-02 02:30 in Dhaka.
    const now = new Date(Date.UTC(2026, 2, 1, 20, 30));
    expect(extendExpiry('', 30, now)).toBe('2026-04-01');
  });

  it('extends from a future expiry', () => {
    const now = new Date(Date.UTC(2026, 0, 10, 6, 0));
    expect(extendExpiry('2026-01-20 00:00:00', 30, now)).toBe('2026-02-19');
  });

  it('falls back to 30 days for a missing validity', () => {
    const now = new Date(Date.UTC(2026, 0, 10, 6, 0));
    expect(extendExpiry('2025-12-01', 0, now)).toBe('2026-02-09');
  });
});
