import { describe, expect, it } from 'vitest';
import { toNavItems } from '@/lib/permissions/server-menu';
import { getNavIcon } from '@/features/shared/command-palette/nav-icons';
import type { AccessMenuGroup } from '@/lib/api/services/access.service';

const menu: AccessMenuGroup[] = [
  {
    id: 'customers',
    label: 'Customers',
    label_bn: 'গ্রাহক',
    items: [
      { id: 'all', name: 'All Customers', name_bn: 'সব গ্রাহক', icon: 'users', basePermission: 'Customers.View', href: '/admin/customers', count: 3 },
      { id: 'empty', name: 'Empty', basePermission: '', href: null, children: [] },
    ],
  },
];

describe('server menu', () => {
  it('maps groups to sections in the chosen language and drops dead entries', () => {
    expect(toNavItems(menu, 'en')).toEqual([
      { id: 'all', label: 'All Customers', href: '/admin/customers', icon: 'users', badge: 3, section: 'Customers' },
    ]);
    expect(toNavItems(menu, 'bn')[0]).toMatchObject({ label: 'সব গ্রাহক', section: 'গ্রাহক' });
  });

  it('honours expired_only and keep_when_expired', () => {
    const item = (id: string, extra: object = {}) => ({ id, name: id, basePermission: 'X', href: `/${id}`, ...extra });
    const flagged: AccessMenuGroup[] = [
      {
        id: 'g',
        label: 'G',
        items: [
          item('plain'),
          item('open'),
          item('recharge', { expired_only: true }),
          item('support', { keep_when_expired: true }),
          item('payments', { href: null, keep_when_expired: true, children: [item('history', { keep_when_expired: true })] }),
        ],
      },
    ];
    const ids = (opens?: (href: string) => boolean) => toNavItems(flagged, 'en', opens).map((i) => i.id);
    expect(ids()).toEqual(['plain', 'open', 'support', 'payments']);
    expect(ids((href) => href === '/open')).toEqual(['open', 'recharge', 'support', 'payments']);
  });

  it('finds an icon whatever the name casing', () => {
    expect(getNavIcon('layout-dashboard')).toBe(getNavIcon('LayoutDashboard'));
    expect(getNavIcon('users')).toBeDefined();
    expect(getNavIcon('nope')).toBeUndefined();
  });
});
