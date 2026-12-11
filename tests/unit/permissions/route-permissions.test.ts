import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROUTE_RULES, isAllowed, permissionForPath, type RouteRules } from '@/lib/permissions/route-permissions';

const PORTALS = ['admin', 'customer', 'employee', 'platform'];
const appDir = join(process.cwd(), 'src/app/(portal)');

/** Routes of every `page.tsx` under a portal, as Next.js serves them. */
const pages = PORTALS.flatMap((portal) =>
  readdirSync(join(appDir, portal), { recursive: true, encoding: 'utf8' })
    .map((f) => f.replace(/\\/g, '/'))
    .filter((f) => /(^|\/)page\.tsx$/.test(f))
    .map((f) => `/${portal}/${f}`.replace(/\/page\.tsx$/, '').replace(/\/\([^/]+\)/g, '')),
);

describe('route permissions', () => {
  it('only declares routes that have a page', () => {
    expect(Object.keys(ROUTE_RULES).filter((r) => !pages.includes(r))).toEqual([]);
  });

  it('declares every portal page', () => {
    expect(pages.filter((p) => !(p in ROUTE_RULES))).toEqual([]);
  });

  it('matches dynamic segments, preferring the static route', () => {
    const rules: RouteRules = {
      '/admin/customers/[id]': 'Customers.View',
      '/admin/customers/new': 'Customers.Create',
      '/admin/files/[...path]': 'Settings.View',
    };
    expect(permissionForPath('/admin/customers/new', rules)).toBe('Customers.Create');
    expect(permissionForPath('/admin/customers/12/', rules)).toBe('Customers.View');
    expect(permissionForPath('/admin/files/a/b', rules)).toBe('Settings.View');
    expect(permissionForPath('/admin/customers/12/edit', rules)).toBeUndefined();
  });

  it('denies an undeclared page, allows `null`, and takes any of a list', () => {
    expect(isAllowed(undefined, { 'Customers.View': true })).toBe(false);
    expect(isAllowed(null, {})).toBe(true);
    expect(isAllowed(['Sms.View', 'Sms.Send'], { 'Sms.Send': true })).toBe(true);
    expect(isAllowed('Sms.View', { 'Sms.Send': true })).toBe(false);
  });
});
