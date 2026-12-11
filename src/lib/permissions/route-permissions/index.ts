import { useAccessStore } from '@/stores/access-store';
import { adminRoutes } from './admin';
import { customerRoutes } from './customer';
import { employeeRoutes } from './employee';
import { platformRoutes } from './platform';
import type { RouteRule, RouteRules } from './types';

export type { RouteRule, RouteRules } from './types';

export const ROUTE_RULES: RouteRules = { ...adminRoutes, ...customerRoutes, ...employeeRoutes, ...platformRoutes };

/** The rule of the page that serves `pathname`; `undefined` when no page declared one. */
export function permissionForPath(pathname: string, rules: RouteRules = ROUTE_RULES): RouteRule | undefined {
  const path = pathname.split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
  if (Object.hasOwn(rules, path)) return rules[path];

  const parts = path.split('/');
  let best: string | undefined;
  let bestStatic = -1;
  for (const pattern of Object.keys(rules)) {
    const segments = pattern.split('/');
    const catchAll = segments.at(-1)?.startsWith('[...') ?? false;
    if (catchAll ? parts.length < segments.length : parts.length !== segments.length) continue;
    if (!segments.every((s, i) => s.startsWith('[') || s === parts[i])) continue;
    const fixed = segments.filter((s) => !s.startsWith('[')).length;
    if (fixed > bestStatic) [best, bestStatic] = [pattern, fixed];
  }
  return best === undefined ? undefined : rules[best];
}

export function isAllowed(rule: RouteRule | undefined, permissions: Record<string, boolean>): boolean {
  if (rule === undefined) return false;
  if (rule === null) return true;
  return typeof rule === 'string' ? permissions[rule] === true : rule.some((c) => permissions[c] === true);
}

/** Whether a shortcut to `href` is worth showing. Reads the store: call it under a component that subscribes. */
export function canOpen(href: string, permissions = useAccessStore.getState().permissions): boolean {
  return isAllowed(permissionForPath(href), permissions);
}
