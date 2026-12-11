import { describe, expect, it, vi } from 'vitest';
import { accessApi } from '@/features/admin/user-access/api';
import { accessErrorMessage } from '@/features/admin/user-access/labels';
import { ApiError, http } from '@/lib/api/client';

describe('access api', () => {
  it('reads the effective list from `permissions`, not the legacy `effective` codes', async () => {
    vi.spyOn(http, 'get').mockResolvedValueOnce({
      user_id: 9,
      name: 'Rahim',
      role: 'employee',
      role_id: 5,
      scope: { type: 'pop_subtree', pop_id: 3 },
      scope_auto: true,
      grants: ['Areas.View'],
      denies: [],
      permissions: [{ code: 'Areas.View', source: 'grant' }],
      effective: ['area.read'],
    });
    const user = await accessApi.user(9);
    expect(user).toMatchObject({ id: 9, scopeAuto: true, scope: { type: 'pop_subtree', pop_id: 3 } });
    expect(user.effective).toEqual([{ code: 'Areas.View', source: 'grant' }]);
  });

  it('explains the last-manager refusal and passes other messages through', () => {
    const t = (_key: string, fallback?: unknown) => String(fallback);
    expect(accessErrorMessage(t, new ApiError('x', 409, 'LAST_ACCESS_MANAGER'))).toContain('Access: Manage');
    expect(accessErrorMessage(t, new ApiError('name already exists', 409, 'CONFLICT'))).toBe('name already exists');
  });
});
