import type { CatalogPermission, EffectivePermission } from '../types';

export interface MatrixModule {
  module: string;
  labelEn: string;
  labelBn: string;
  permissions: CatalogPermission[];
}

export interface MatrixGroup {
  group: string;
  modules: MatrixModule[];
}

/** Catalogue order is kept: group → module row → actions. */
export function groupCatalog(catalog: CatalogPermission[]): MatrixGroup[] {
  const groups = new Map<string, Map<string, MatrixModule>>();
  for (const p of catalog) {
    const modules = groups.get(p.group) ?? new Map<string, MatrixModule>();
    groups.set(p.group, modules);
    const row = modules.get(p.module) ?? {
      module: p.module,
      labelEn: p.moduleLabelEn,
      labelBn: p.moduleLabelBn,
      permissions: [],
    };
    row.permissions.push(p);
    modules.set(p.module, row);
  }
  return [...groups].map(([group, modules]) => ({ group, modules: [...modules.values()] }));
}

/** `code` and everything it needs, directly or not. */
export function withDependencies(catalog: CatalogPermission[], codes: Iterable<string>): Set<string> {
  const byCode = new Map(catalog.map((p) => [p.code, p]));
  const out = new Set<string>();
  const todo = [...codes];
  while (todo.length) {
    const code = todo.pop()!;
    if (out.has(code)) continue;
    out.add(code);
    todo.push(...(byCode.get(code)?.dependsOn ?? []));
  }
  return out;
}

/** `codes` and everything that cannot stay without one of them. */
function withDependents(catalog: CatalogPermission[], codes: Iterable<string>): Set<string> {
  const out = new Set(codes);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of catalog) {
      if (!out.has(p.code) && p.dependsOn.some((d) => out.has(d))) {
        out.add(p.code);
        grew = true;
      }
    }
  }
  return out;
}

/** Checking adds what the codes depend on; unchecking removes what depends on them. */
export function setCodes(
  catalog: CatalogPermission[],
  selected: ReadonlySet<string>,
  codes: string[],
  on: boolean,
): Set<string> {
  if (on) return new Set([...selected, ...withDependencies(catalog, codes)]);
  const removed = withDependents(catalog, codes);
  return new Set([...selected].filter((c) => !removed.has(c)));
}

/**
 * The grants and denies that turn `template` into `target`, the way the server computes it (`domain::overrides_for`).
 * Overrides the user already had are kept while they still agree with `target`.
 */
export function overridesFor(
  catalog: CatalogPermission[],
  template: string[],
  target: ReadonlySet<string>,
  previous: { grants: string[]; denies: string[] },
): { grants: string[]; denies: string[] } {
  const base = new Set(template);
  const grants = new Set([...target].filter((c) => !base.has(c)));
  previous.grants.filter((c) => target.has(c)).forEach((c) => grants.add(c));
  const denies = new Set(
    [...withDependencies(catalog, [...base, ...grants]), ...base, ...previous.denies].filter((c) => !target.has(c)),
  );
  return { grants: [...grants].sort(), denies: [...denies].sort() };
}

/** What the server will compute (PLAN §3): template ∪ grants + dependencies − denies. Deny wins. */
export function previewEffective(
  catalog: CatalogPermission[],
  template: string[],
  grants: string[],
  denies: string[],
): EffectivePermission[] {
  const templateSet = new Set(template);
  const grantSet = new Set(grants);
  const denied = new Set(denies);
  const known = new Set(catalog.map((p) => p.code));
  return [...withDependencies(catalog, [...template, ...grants])]
    .filter((c) => known.has(c) && !denied.has(c))
    .sort()
    .map((code) => ({
      code,
      source: grantSet.has(code) ? 'grant' : templateSet.has(code) ? 'role' : 'dependency',
    }));
}

/** Rows a template of `portal` may hold, plus whatever is already on it. */
export function catalogForPortal(
  catalog: CatalogPermission[],
  portal: string,
  keep: ReadonlySet<string>,
): CatalogPermission[] {
  return catalog.filter((p) => !p.portals.length || p.portals.includes(portal) || keep.has(p.code));
}

/** Which portal a login role belongs to (`Portal::from_role`). */
export function portalOfRole(role: string): string {
  switch (role) {
    case 'super_admin':
      return 'platform';
    case 'admin':
    case 'sAdmin':
      return 'admin';
    case 'resellerAdmin':
      return 'reseller';
    case 'employee':
      return 'employee';
    default:
      return 'customer';
  }
}
