import { describe, expect, it } from 'vitest';
import {
  availableMethods,
  daysLeft,
  isPayMethod,
  pickMethod,
  priceTrend,
  type PlanPrice,
} from '@/features/marketing/guest-wifi/payments';

describe('availableMethods', () => {
  it('keeps known wallets in a fixed order', () => {
    expect(availableMethods({ methods: ['rocket', 'bkash', 'paypal'] })).toEqual([
      'bkash',
      'rocket',
    ]);
  });

  it('falls back to the bkash flag for older servers', () => {
    expect(availableMethods({ bkash: true })).toEqual(['bkash']);
    expect(availableMethods({ bkash: false })).toEqual([]);
    expect(availableMethods({ methods: [], bkash: true })).toEqual([]);
  });
});

describe('pickMethod', () => {
  it('keeps the remembered wallet while it is offered', () => {
    expect(pickMethod(['bkash', 'nagad'], 'nagad')).toBe('nagad');
  });

  it('falls back to the first wallet', () => {
    expect(pickMethod(['bkash', 'nagad'], 'rocket')).toBe('bkash');
    expect(pickMethod(['nagad'], 'junk')).toBe('nagad');
    expect(pickMethod(['nagad'], null)).toBe('nagad');
    expect(pickMethod([], 'bkash')).toBeNull();
  });

  it('recognises wallet names', () => {
    expect(isPayMethod('rocket')).toBe(true);
    expect(isPayMethod('Rocket')).toBe(false);
    expect(isPayMethod(1)).toBe(false);
  });
});

describe('priceTrend', () => {
  const price = (base: number, now: number): PlanPrice => ({
    planId: 1,
    basePriceCents: base,
    priceCents: now,
    ruleId: base === now ? null : 9,
    ruleName: base === now ? null : 'Evening',
  });

  it('marks peak and off-peak prices', () => {
    expect(priceTrend(price(2000, 3000))).toBe('peak');
    expect(priceTrend(price(2000, 1500))).toBe('offpeak');
  });

  it('is null for the normal price or no data', () => {
    expect(priceTrend(price(2000, 2000))).toBeNull();
    expect(priceTrend(undefined)).toBeNull();
  });
});

describe('daysLeft', () => {
  it('rounds up to whole days', () => {
    expect(daysLeft(1)).toBe(1);
    expect(daysLeft(86_400)).toBe(1);
    expect(daysLeft(86_401)).toBe(2);
    expect(daysLeft(30 * 86_400)).toBe(30);
  });

  it('is zero once expired', () => {
    expect(daysLeft(0)).toBe(0);
    expect(daysLeft(-5)).toBe(0);
  });
});
