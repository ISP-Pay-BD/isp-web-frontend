import { afterEach, describe, expect, it } from 'vitest';
import { render, renderHook, screen } from '@testing-library/react';
import { createElement } from 'react';
import { can, useCan } from '@/lib/permissions/can';
import { Can } from '@/lib/permissions/CanGate';
import { useAccessStore } from '@/stores/access-store';
import { useAuthStore } from '@/stores/auth-store';

describe('permissions/can', () => {
  afterEach(() => useAccessStore.getState().reset());

  it('grants only codes the server sent as true', () => {
    useAccessStore.setState({ permissions: { 'Customers.View': true, 'Customers.Delete': false } });
    expect(can('Customers.View')).toBe(true);
    expect(can('Customers.Delete')).toBe(false);
    expect(can('Routers.View')).toBe(false);
  });

  it('has no role bypass: an admin without the code is refused', () => {
    useAuthStore.setState({ user: { id: '1', role: 'admin' } as never });
    expect(can('Customers.View')).toBe(false);
    expect(renderHook(() => useCan()).result.current('Customers.View')).toBe(false);
  });

  it('<Can> renders its fallback without the permission', () => {
    useAccessStore.setState({ permissions: { 'Routers.Edit': true } });
    render(
      createElement('div', null, [
        // eslint-disable-next-line react/no-children-prop
        createElement(Can, { key: 'a', code: 'Routers.Edit', children: 'edit' }),
        // eslint-disable-next-line react/no-children-prop
        createElement(Can, { key: 'b', code: 'Routers.Delete', fallback: 'no-delete', children: 'delete' }),
      ]),
    );
    expect(screen.getByText('editno-delete')).toBeInTheDocument();
  });
});
