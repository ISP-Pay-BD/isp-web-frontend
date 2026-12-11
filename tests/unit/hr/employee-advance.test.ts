import { describe, expect, it } from 'vitest';
import { toAdvanceBody } from '@/features/employee/advance-salary/hooks/use-employee-advance';
import { mapAdvance } from '@/features/employee/shared/lib/mappers';

describe('employee advance request (R3-N9)', () => {
  it('sends paisa as `amount_cents`, which the backend requires', () => {
    expect(toAdvanceBody({ amount: 1500.55, reason: ' rent ' })).toEqual({ amount_cents: 150055, reason: 'rent' });
  });

  it('reads the amount back in taka', () => {
    expect(mapAdvance({ id: 1, amount_cents: 150055, status: 'pending' }).amount).toBe(1500.55);
  });
});
