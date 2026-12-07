import { describe, expect, it } from 'vitest';
import { makePaymentPath } from '@/features/marketing/make-payment/hooks/use-make-payment';

// L2-8: the start URL used to be `/{id}?sig=AB/bkash?sig=AB`, which hits the GET-only `/{id}` route.
describe('public make-payment URLs', () => {
  it('puts the gateway before the signature', () => {
    expect(makePaymentPath('12', 'AB', 'bkash')).toBe(
      '/v1/public/payments/make-payment/12/bkash?sig=AB',
    );
  });

  it('has exactly one query string', () => {
    const url = makePaymentPath('12', 'A/B+C', 'nagad');
    expect(url.split('?')).toHaveLength(2);
    expect(url).toBe('/v1/public/payments/make-payment/12/nagad?sig=A%2FB%2BC');
  });

  it('works without a signature', () => {
    expect(makePaymentPath('12', undefined, 'bkash')).toBe(
      '/v1/public/payments/make-payment/12/bkash',
    );
    expect(makePaymentPath('12')).toBe('/v1/public/payments/make-payment/12');
  });
});
