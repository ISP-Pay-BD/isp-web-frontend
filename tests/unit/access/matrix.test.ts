import { describe, expect, it } from 'vitest';
import {
  catalogForPortal,
  groupCatalog,
  overridesFor,
  previewEffective,
  setCodes,
} from '@/features/admin/user-access/lib/matrix';
import type { CatalogPermission } from '@/features/admin/user-access/types';

const perm = (code: string, dependsOn: string[] = [], portals = ['admin', 'employee']): CatalogPermission => {
  const [module, action] = code.split('.');
  return {
    code,
    group: 'Customers',
    module,
    action,
    moduleLabelEn: module,
    moduleLabelBn: module,
    labelEn: action,
    labelBn: action,
    dependsOn,
    platformOnly: false,
    portals,
  };
};

const catalog = [
  perm('Customers.View'),
  perm('Customers.Delete', ['Customers.View']),
  perm('Areas.View'),
  perm('Portal.View', [], ['customer']),
];

describe('permission matrix rules', () => {
  it('groups by group and module, keeping catalogue order', () => {
    const [group] = groupCatalog(catalog);
    expect(group.modules.map((m) => m.module)).toEqual(['Customers', 'Areas', 'Portal']);
    expect(group.modules[0].permissions.map((p) => p.action)).toEqual(['View', 'Delete']);
  });

  it('adds what a checked code depends on and removes what depends on an unchecked one', () => {
    const on = setCodes(catalog, new Set(), ['Customers.Delete'], true);
    expect([...on].sort()).toEqual(['Customers.Delete', 'Customers.View']);
    expect([...setCodes(catalog, on, ['Customers.View'], false)]).toEqual([]);
  });

  it('turns a wanted set into overrides that reproduce it, with deny winning', () => {
    const template = ['Customers.View', 'Areas.View'];
    const target = new Set(['Customers.View', 'Customers.Delete']);
    const o = overridesFor(catalog, template, target, { grants: [], denies: [] });
    expect(o).toEqual({ grants: ['Customers.Delete'], denies: ['Areas.View'] });
    expect(previewEffective(catalog, template, o.grants, o.denies)).toEqual([
      { code: 'Customers.Delete', source: 'grant' },
      { code: 'Customers.View', source: 'role' },
    ]);
  });

  it('keeps earlier overrides that still agree', () => {
    const o = overridesFor(catalog, ['Areas.View'], new Set(['Areas.View']), {
      grants: ['Areas.View'],
      denies: ['Customers.Delete'],
    });
    expect(o).toEqual({ grants: ['Areas.View'], denies: ['Customers.Delete'] });
  });

  it('offers only the portal’s permissions, plus what is already held', () => {
    const codes = (keep: string[]) => catalogForPortal(catalog, 'admin', new Set(keep)).map((p) => p.code);
    expect(codes([])).not.toContain('Portal.View');
    expect(codes(['Portal.View'])).toContain('Portal.View');
  });
});
