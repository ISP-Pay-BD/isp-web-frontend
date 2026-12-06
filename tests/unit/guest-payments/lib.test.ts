import { describe, expect, it } from 'vitest';
import {
  ALL_DAYS_MASK,
  assignBody,
  commissionCents,
  daysFromMask,
  hhmm,
  isAllDay,
  maskFromDays,
  moneyStatusTone,
  payoutSettingsBody,
  payoutSettingsToForm,
  priceUnderRule,
  resellerBody,
  resellerToForm,
  resellerPayoutBody,
  ruleBody,
  ruleToForm,
  ruleValueLabel,
  subscriptionPlanBody,
  subscriptionPlanToForm,
  validateAssign,
  validatePayoutSettings,
  validateReseller,
  validateResellerPayout,
  validateRule,
  validateSubscriptionPlan,
  when,
} from '@/features/admin/guest-payments/lib';

describe('weekday masks', () => {
  it('round-trips days with bit 0 = Sunday', () => {
    expect(maskFromDays([0])).toBe(1);
    expect(maskFromDays([5, 6])).toBe(0b110_0000);
    expect(maskFromDays([0, 1, 2, 3, 4, 5, 6])).toBe(ALL_DAYS_MASK);
    expect(daysFromMask(0b100_0001)).toEqual([0, 6]);
  });

  it('ignores out-of-range days', () => {
    expect(maskFromDays([-1, 7, 2])).toBe(0b100);
  });
});

describe('rule display', () => {
  it('trims seconds and spots all-day rules', () => {
    expect(hhmm('18:00:00')).toBe('18:00');
    expect(hhmm(null)).toBe('');
    expect(isAllDay({ startTime: '00:00:00', endTime: '00:00' })).toBe(true);
    expect(isAllDay({ startTime: '18:00', endTime: '22:00' })).toBe(false);
  });

  it('labels multiplier and fixed rules', () => {
    expect(ruleValueLabel({ mode: 'multiplier', multiplier: 1.5, fixedPriceCents: null })).toBe(
      '×1.5',
    );
    expect(ruleValueLabel({ mode: 'fixed', multiplier: null, fixedPriceCents: 1950 })).toBe(
      '৳19.50',
    );
  });
});

describe('priceUnderRule', () => {
  it('multiplies and rounds to the paisa', () => {
    expect(priceUnderRule(2000, { mode: 'multiplier', multiplier: 1.5, fixedPriceCents: null })).toBe(
      3000,
    );
    expect(priceUnderRule(1999, { mode: 'multiplier', multiplier: 0.5, fixedPriceCents: null })).toBe(
      1000,
    );
  });

  it('uses the fixed price, falling back to base when missing', () => {
    expect(priceUnderRule(2000, { mode: 'fixed', multiplier: null, fixedPriceCents: 1500 })).toBe(
      1500,
    );
    expect(priceUnderRule(2000, { mode: 'fixed', multiplier: null, fixedPriceCents: null })).toBe(
      2000,
    );
  });

  it('keeps the base price for a bad multiplier', () => {
    expect(priceUnderRule(2000, { mode: 'multiplier', multiplier: -1, fixedPriceCents: null })).toBe(
      2000,
    );
    expect(priceUnderRule(2000, { mode: 'multiplier', multiplier: null, fixedPriceCents: null })).toBe(
      2000,
    );
  });
});

describe('price rule form', () => {
  it('defaults to every day, evening peak ×1.5', () => {
    const f = ruleToForm(null);
    expect(f.days).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(f.startTime).toBe('18:00');
    expect(f.multiplier).toBe('1.5');
    expect(validateRule({ ...f, name: 'Evening' })).toEqual({});
  });

  it('rejects bad times, no days, bad multiplier and priority', () => {
    const e = validateRule({
      ...ruleToForm(null),
      name: ' ',
      startTime: '25:00',
      endTime: '7pm',
      days: [],
      multiplier: '11',
      priority: '2000',
    });
    expect(e).toEqual({
      name: 'Enter a name',
      startTime: 'Enter a time like 18:00',
      endTime: 'Enter a time like 18:00',
      days: 'Pick at least one weekday',
      multiplier: 'Enter a multiplier between 0 and 10',
      priority: 'Enter a priority between -1000 and 1000',
    });
  });

  it('checks the fixed price only in fixed mode', () => {
    const f = { ...ruleToForm(null), name: 'Night', mode: 'fixed' as const, multiplier: 'x' };
    expect(validateRule({ ...f, fixedPrice: '' })).toEqual({
      fixedPrice: 'Enter an amount like 20 or 19.50',
    });
    expect(validateRule({ ...f, fixedPrice: '15' })).toEqual({});
  });

  it('builds the API body', () => {
    const body = ruleBody({
      ...ruleToForm(null),
      planId: '4',
      name: ' Weekend ',
      days: [5, 6],
      mode: 'fixed',
      fixedPrice: '19.50',
      priority: '-3',
    });
    expect(body).toEqual({
      plan_id: 4,
      name: 'Weekend',
      weekdays: 0b110_0000,
      start_time: '18:00',
      end_time: '22:00',
      mode: 'fixed',
      multiplier: null,
      fixed_price_cents: 1950,
      priority: -3,
      active: true,
    });
    expect(ruleBody({ ...ruleToForm(null), name: 'All' }).plan_id).toBeNull();
  });
});

describe('subscription plan form', () => {
  it('validates days, price and speeds', () => {
    const ok = { ...subscriptionPlanToForm(null), name: 'Monthly' };
    expect(validateSubscriptionPlan(ok)).toEqual({});
    expect(
      validateSubscriptionPlan({ ...ok, days: '0', price: 'abc', downKbps: '10', upKbps: '1.5' }),
    ).toEqual({
      days: 'Enter 1 to 366 days',
      price: 'Enter an amount like 20 or 19.50',
      downKbps: 'Enter a speed of 64 kbps or more',
      upKbps: 'Enter a speed of 64 kbps or more',
    });
  });

  it('builds the API body with empty speeds as null', () => {
    expect(
      subscriptionPlanBody({ ...subscriptionPlanToForm(null), name: ' 30 days ', price: '300' }),
    ).toEqual({
      name: '30 days',
      days: 30,
      price_cents: 30000,
      down_kbps: null,
      up_kbps: null,
      active: true,
      sort_order: 0,
    });
  });
});

describe('reseller forms', () => {
  it('validates phone and commission', () => {
    const f = { ...resellerToForm(null), name: 'Rahim Store' };
    expect(validateReseller(f)).toEqual({});
    expect(validateReseller({ ...f, phone: '+8801712345678' })).toEqual({});
    expect(validateReseller({ ...f, phone: '12345', commissionPercent: '101' })).toEqual({
      phone: 'Enter a valid mobile number like 01712345678',
      commissionPercent: 'Enter a commission between 0 and 100',
    });
  });

  it('turns empty text into null', () => {
    expect(resellerBody({ ...resellerToForm(null), name: 'Shop', commissionPercent: '12.5' })).toEqual(
      {
        name: 'Shop',
        phone: null,
        address: null,
        commission_percent: 12.5,
        active: true,
        notes: null,
      },
    );
  });

  it('assigns a batch with or without an override', () => {
    expect(assignBody('3', '')).toEqual({ reseller_id: 3, commission_percent: null });
    expect(assignBody('', '')).toEqual({ reseller_id: null, commission_percent: null });
    expect(assignBody('3', '7.5')).toEqual({ reseller_id: 3, commission_percent: 7.5 });
    expect(validateAssign('3', '150')).toEqual({
      percent: 'Enter a commission between 0 and 100',
    });
    expect(validateAssign('', '150')).toEqual({});
  });

  it('caps a payout at the balance', () => {
    const f = { amount: '50', method: 'cash' as const, note: '' };
    expect(validateResellerPayout(f, 5000)).toEqual({});
    expect(validateResellerPayout(f, 4999)).toEqual({
      amount: 'The amount is more than the balance',
    });
    expect(validateResellerPayout({ ...f, amount: '0' }, 5000)).toEqual({
      amount: 'Enter an amount like 20 or 19.50',
    });
    expect(resellerPayoutBody(f)).toEqual({ amount_cents: 5000, method: 'cash', note: null });
  });
});

describe('commissionCents', () => {
  it('rounds down to the paisa', () => {
    expect(commissionCents(2000, 10)).toBe(200);
    expect(commissionCents(999, 12.5)).toBe(124);
  });

  it('pays nothing for bad input', () => {
    expect(commissionCents(0, 10)).toBe(0);
    expect(commissionCents(2000, -1)).toBe(0);
    expect(commissionCents(2000, 101)).toBe(0);
  });
});

describe('payout settings', () => {
  it('defaults to off, 3 tries, 30 minutes', () => {
    const f = payoutSettingsToForm(undefined);
    expect(f).toEqual({ autoPayout: false, maxAuto: '', maxAttempts: '3', retryMinutes: '30' });
    expect(validatePayoutSettings(f)).toEqual({});
    expect(payoutSettingsBody({ ...f, autoPayout: true, maxAuto: '500' })).toEqual({
      auto_payout: true,
      max_auto_cents: 50000,
      max_attempts: 3,
      retry_minutes: 30,
    });
  });

  it('rejects out-of-range values', () => {
    expect(
      validatePayoutSettings({
        autoPayout: true,
        maxAuto: '0',
        maxAttempts: '11',
        retryMinutes: '2000',
      }),
    ).toEqual({
      maxAuto: 'Enter an amount like 20 or 19.50',
      maxAttempts: 'Enter 1 to 10 attempts',
      retryMinutes: 'Enter 1 to 1440 minutes',
    });
  });
});

describe('display helpers', () => {
  it('formats server times', () => {
    expect(when('2026-12-07T10:30:45')).toBe('2026-12-07 10:30');
    expect(when(null)).toBe('—');
  });

  it('maps statuses to badge tones', () => {
    expect(moneyStatusTone('sent')).toBe('success');
    expect(moneyStatusTone('queued')).toBe('warning');
    expect(moneyStatusTone('failed')).toBe('info');
    expect(moneyStatusTone('manual')).toBe('danger');
    expect(moneyStatusTone('other')).toBe('neutral');
  });
});

