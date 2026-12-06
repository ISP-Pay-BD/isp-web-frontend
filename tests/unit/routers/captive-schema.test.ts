import { describe, expect, it } from 'vitest';
import { captiveSettingsSchema, isIpv4 } from '@/features/admin/routers/schemas/captive.schema';

const base = {
  captive_portal_enabled: 'inherit' as const,
  captive_portal_url: '',
  captive_portal_proxy_port: null,
  captive_portal_allowed_domains: '',
  captive_portal_dns_ip: '',
};

describe('captive settings schema', () => {
  it('accepts all-empty (inherit everything)', () => {
    expect(captiveSettingsSchema.safeParse(base).success).toBe(true);
  });

  it('accepts a full override', () => {
    const r = captiveSettingsSchema.safeParse({
      ...base,
      captive_portal_enabled: 'yes',
      captive_portal_url: 'https://portal.example/cp',
      captive_portal_proxy_port: 8090,
      captive_portal_dns_ip: '10.9.9.1',
    });
    expect(r.success).toBe(true);
  });

  it('rejects a bad URL, port and DNS IP', () => {
    expect(captiveSettingsSchema.safeParse({ ...base, captive_portal_url: 'portal' }).success).toBe(false);
    expect(captiveSettingsSchema.safeParse({ ...base, captive_portal_proxy_port: 70000 }).success).toBe(false);
    expect(captiveSettingsSchema.safeParse({ ...base, captive_portal_dns_ip: '300.1.1.1' }).success).toBe(false);
  });

  it('validates IPv4 for the block box', () => {
    expect(isIpv4('10.0.0.25')).toBe(true);
    expect(isIpv4(' 10.0.0.25 ')).toBe(true);
    expect(isIpv4('10.0.0')).toBe(false);
    expect(isIpv4('abc')).toBe(false);
  });
});
