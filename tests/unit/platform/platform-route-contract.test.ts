import { beforeEach, describe, expect, it, vi } from 'vitest';

const httpMocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/api/client')>();
  return { ...mod, http: httpMocks };
});

import { platformService } from '@/lib/api/services/platform.service';

const input = {
  name: 'Pro',
  price: 500,
  pricing_type: 'monthly' as const,
  plan_type: 'custom' as const,
  max_customers: 0,
  preview_days: 0,
  base_fee: 0,
  per_user_rate: 0,
  min_topup: 0,
  trial_days: 7,
  is_public: false,
  is_active: false,
  sort_order: 1,
  features_text: '+ Billing\n- SMS\nReports',
  assigned_user_id: 12,
};
const features = ['Billing', { label: 'SMS', included: false }, 'Reports'];

describe('platform routes the Rust router offers', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tenant status is POST, not PATCH', async () => {
    await platformService.setTenantStatus('4', 'suspended');
    expect(httpMocks.post).toHaveBeenCalledWith('/v1/platform/tenants/4/status', { status: 'suspended' });
    expect(httpMocks.patch).not.toHaveBeenCalled();
  });

  it('tenant edit is PATCH {name, branding_json}, keeping other branding keys', async () => {
    httpMocks.get.mockResolvedValueOnce({ id: 4, status: 'active', branding_json: { logo_url: '/l.png' } });
    httpMocks.patch.mockResolvedValueOnce({ id: 4 });

    await platformService.updateTenant('4', { name: 'Alpha', primary_color: '#111111', secondary_color: '', status: 'suspended' });

    expect(httpMocks.put).not.toHaveBeenCalled();
    expect(httpMocks.patch).toHaveBeenCalledWith('/v1/platform/tenants/4', {
      name: 'Alpha',
      branding_json: { logo_url: '/l.png', primary_color: '#111111', secondary_color: '' },
    });
    expect(httpMocks.post).toHaveBeenCalledWith('/v1/platform/tenants/4/status', { status: 'suspended' });
  });

  it('reads the flat Rust tenant detail', async () => {
    httpMocks.get.mockResolvedValueOnce({ id: 4, name: 'Alpha', slug: 'alpha', status: 'active', branding_json: { primary_color: '#111111' } });
    const { tenant } = await platformService.getTenantById('4');
    expect(tenant).toMatchObject({ name: 'Alpha', slug: 'alpha', primaryColor: '#111111' });
  });

  it('packages read, create, update and delete through /platform/packages', async () => {
    httpMocks.get.mockResolvedValueOnce({
      items: [{ id: '3', name: 'Pro', price_bdt: 500, billing_cycle: 'yearly', plan_type: 'fixed', features: ['Billing', { label: 'SMS', included: false }] }],
      total: 1,
    });
    const list = await platformService.getAdminPackages();
    expect(httpMocks.get.mock.calls[0][0]).toBe('/v1/platform/packages');
    expect(list.items[0]).toMatchObject({ pricingType: 'yearly', featuresText: '+ Billing\n- SMS' });

    httpMocks.post.mockResolvedValueOnce({ id: '8' });
    await platformService.createAdminPackage(input);
    expect(httpMocks.post.mock.calls[0][0]).toBe('/v1/platform/packages');
    expect(httpMocks.post.mock.calls[0][1]).toMatchObject({ isActive: false, preview: 0, features });
    expect(httpMocks.patch).toHaveBeenCalledWith('/v1/platform/admin-packages/8', { assigned_user_id: 12 });

    await platformService.updateAdminPackage('3', input);
    expect(httpMocks.put.mock.calls[0][0]).toBe('/v1/platform/packages/3');
    // The list does not return preview days, so an edit showing 0 must not overwrite them.
    expect(httpMocks.put.mock.calls[0][1]).not.toHaveProperty('preview');

    await platformService.deleteAdminPackage('3');
    expect(httpMocks.delete).toHaveBeenCalledWith('/v1/platform/packages/3');
  });
});
