import { describe, it, expect } from 'vitest';
import { transformBackendAuthUser } from '@/lib/api/adapters/auth.adapter';

describe('auth.adapter', () => {
  it('transforms backend auth response into frontend User model', () => {
    const rawData = {
      user_id: 101,
      name: 'Rahim Admin',
      email: 'rahim@isppaybd.com',
      mobile: '01711000000',
      role: 'admin',
      status: 'active',
      tenant_id: 2,
    };

    const user = transformBackendAuthUser(rawData);
    expect(user.id).toBe('101');
    expect(user.name).toBe('Rahim Admin');
    expect(user.email).toBe('rahim@isppaybd.com');
    expect(user.phone).toBe('01711000000');
    expect(user.role).toBe('admin');
    expect(user.status).toBe('active');
    expect(user.tenantId).toBe('2');
  });
});
