import { describe, expect, it } from 'vitest';
import { isCustomDomain } from '@/lib/api/portal-host';

const platform = ['https://app.isp.com', undefined];
const custom = (host: string, base: string | undefined = 'isp.com') => isCustomDomain(host, base, platform);

describe('custom domain detection', () => {
  it('is the ISP own domain only outside the platform site', () => {
    expect(custom('seicustomer.com')).toBe(true);
    expect(custom('billing.seicustomer.com.bd')).toBe(true);
    expect(custom('evilisp.com')).toBe(true);
    for (const host of ['isp.com', 'acme.isp.com', 'app.isp.com']) expect(custom(host)).toBe(false);
  });

  it('never matches dev hosts, or anything without a configured base domain', () => {
    for (const host of ['localhost', 'alpha.localhost', '192.168.0.5']) expect(custom(host)).toBe(false);
    expect(isCustomDomain('seicustomer.com', undefined, platform)).toBe(false);
  });
});
