import { describe, expect, it } from 'vitest';
import {
  fromLocalInput,
  takaToCents,
  toLocalInput,
  toManualInvoiceBody,
  toPatchBody,
  toPaymentDetails,
} from '@/features/admin/customer-payments/lib/payment-admin';
import { paymentEditSchema } from '@/features/admin/customer-payments/schemas/payment-edit.schema';
import { manualInvoiceSchema } from '@/features/admin/customer-payments/schemas/manual-invoice.schema';

describe('customer payment admin mappers', () => {
  it('converts taka to cents without float drift', () => {
    expect(takaToCents(500)).toBe(50000);
    expect(takaToCents('12.34')).toBe(1234);
    expect(takaToCents('12.345')).toBe(1235);
    expect(takaToCents(0.1 + 0.2)).toBe(30);
  });

  it('round-trips the datetime-local value without a timezone shift', () => {
    expect(toLocalInput('2026-11-30 14:05:09')).toBe('2026-11-30T14:05');
    expect(toLocalInput(null)).toBe('');
    expect(fromLocalInput('2026-11-30T14:05')).toBe('2026-11-30 14:05:00');
    expect(fromLocalInput('bad')).toBeUndefined();
  });

  it('maps Rust PaymentDetails for the edit page', () => {
    const d = toPaymentDetails({
      payment_id: 42,
      customer: { id: 7, name: 'Rahim', phone: '01700000000', package_name: '10 Mbps' },
      amount_cents: 50000,
      pay_amount_cents: null,
      month: 'november',
      status: 'completed',
      method: 'bKash',
      reference: 'TRX1',
      note: null,
      paid_at: '2026-11-02 10:00:00',
    });
    expect(d).toMatchObject({
      id: '42',
      customerId: '7',
      amountBdt: 500,
      paidAmountBdt: 500,
      month: 'November',
      status: 'successful',
      method: 'bKash',
      reference: 'TRX1',
      note: '',
      paidAtLocal: '2026-11-02T10:00',
    });
  });

  it('builds the PATCH body with Rust-native names', () => {
    const v = paymentEditSchema.parse({
      amountBdt: '499.5',
      month: 'November',
      method: 'Cash',
      status: 'successful',
      reference: ' R ',
      note: '',
      paidAt: '2026-11-02T10:00',
    });
    expect(toPatchBody(v)).toEqual({
      amount_cents: 49950,
      method: 'Cash',
      status: 'successful',
      reference: 'R',
      note: '',
      month: 'November',
      paid_at: '2026-11-02 10:00:00',
    });
    expect(toPatchBody({ ...v, paidAt: '' })).not.toHaveProperty('paid_at');
  });

  it('rejects invalid edits', () => {
    expect(paymentEditSchema.safeParse({ amountBdt: 0, month: 'May', method: 'Cash', status: 'pending' }).success).toBe(false);
    expect(paymentEditSchema.safeParse({ amountBdt: 1, month: 'May', method: 'Cash', status: 'refunded' }).success).toBe(false);
    expect(paymentEditSchema.safeParse({ amountBdt: 1, month: 'May', method: 'Cash', status: 'pending', paidAt: '2026-1-1' }).success).toBe(false);
  });

  it('builds the manual invoice body', () => {
    const v = manualInvoiceSchema.parse({ customerId: '15', amountBdt: '800', month: 'December', note: '  extra  ' });
    expect(toManualInvoiceBody(v)).toEqual({ customer_id: 15, amount_cents: 80000, month: 'December', note: 'extra' });
    expect(toManualInvoiceBody({ ...v, note: ' ' })).not.toHaveProperty('note');
    expect(manualInvoiceSchema.safeParse({ customerId: '', amountBdt: 1, month: 'May' }).success).toBe(false);
  });
});
