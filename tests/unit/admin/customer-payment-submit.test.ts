import { describe, expect, it } from 'vitest';
import {
  paymentSchema,
  toPaymentCreateBody,
} from '@/features/admin/customer-payments/schemas/payment.schema';

const messages = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

const valid = {
  customerId: '42',
  customerName: 'Rahim',
  amountBdt: '1050.50',
  billingMonth: '2026-12',
  method: 'bkash',
  status: 'successful' as const,
  trxId: '',
  note: '',
};

describe('customer payment form schema', () => {
  it('accepts a complete payment and coerces the amount to a number', () => {
    const r = paymentSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.amountBdt).toBe(1050.5);
  });

  it('requires a customer, a positive amount, a month and a method', () => {
    const r = messages(
      paymentSchema.safeParse({
        ...valid,
        customerId: '',
        amountBdt: '0',
        billingMonth: '',
        method: '',
      }),
    );
    expect(r).toEqual({
      customerId: 'Select a customer',
      amountBdt: 'Amount must be greater than 0',
      billingMonth: 'Choose the billing month',
      method: 'Choose how the money was received',
    });
  });

  it('rejects a negative amount and an unknown status', () => {
    const r = messages(paymentSchema.safeParse({ ...valid, amountBdt: '-5', status: 'refunded' }));
    expect(r.amountBdt).toBe('Amount must be greater than 0');
    expect(r.status).toBeDefined();
  });

  it('limits the transaction id and note length', () => {
    const r = messages(
      paymentSchema.safeParse({ ...valid, trxId: 'x'.repeat(101), note: 'y'.repeat(256) }),
    );
    expect(Object.keys(r).sort()).toEqual(['note', 'trxId']);
  });
});

describe('customer payment submit mapping', () => {
  const input = {
    customerId: '42',
    amountBdt: 1050.5,
    billingMonth: '2026-12',
    status: 'pending' as const,
    method: 'cash',
  };

  it('maps the form to the backend contract', () => {
    expect(toPaymentCreateBody(input)).toEqual({
      customer: 42,
      amount: 1050.5,
      month: '2026-12',
      status: 'pending',
      paid_via: 'cash',
    });
  });

  it('sends trimmed trx id and note only when they are not blank', () => {
    expect(
      toPaymentCreateBody({ ...input, trxId: '  TX123 ', note: ' paid at counter ' }),
    ).toMatchObject({
      method_trx: 'TX123',
      comment: 'paid at counter',
    });
    const blank = toPaymentCreateBody({ ...input, trxId: '   ', note: '' });
    expect(blank).not.toHaveProperty('method_trx');
    expect(blank).not.toHaveProperty('comment');
  });

  it('runs end to end: parsed form values map to the payload', () => {
    const parsed = paymentSchema.parse({ ...valid, trxId: 'ABC' });
    expect(toPaymentCreateBody(parsed)).toEqual({
      customer: 42,
      amount: 1050.5,
      month: '2026-12',
      status: 'successful',
      paid_via: 'bkash',
      method_trx: 'ABC',
    });
  });
});
