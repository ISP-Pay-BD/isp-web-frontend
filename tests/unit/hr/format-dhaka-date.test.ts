import { describe, expect, it } from 'vitest';
import { formatDhakaDate } from '@/lib/format/date';

describe('formatDhakaDate (G-10 paid_at)', () => {
  it('returns the Asia/Dhaka calendar day (2026-11-29) when UTC clock is 2026-11-28T19:30:00Z', () => {
    const clock = new Date('2026-11-28T19:30:00Z');
    expect(formatDhakaDate(clock)).toBe('2026-11-29');
  });
});
