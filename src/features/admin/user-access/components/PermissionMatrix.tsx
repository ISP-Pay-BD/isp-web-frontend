'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/shared/EmptyState';
import { useLocale } from '@/i18n/locale-context';
import { cn } from '@/lib/utils';
import { groupCatalog, setCodes } from '../lib/matrix';
import { actionLabel, groupLabel, moduleLabel } from '../labels';
import type { CatalogPermission } from '../types';

interface PermissionMatrixProps {
  catalog: CatalogPermission[];
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  readOnly?: boolean;
  /** Escalation guard: a code the signed-in user lacks cannot be newly checked. */
  canGrant?: (code: string) => boolean;
  /** Marks a cell that differs from the user's template. */
  overrideOf?: (code: string) => 'grant' | 'deny' | null;
}

export function PermissionMatrix({
  catalog,
  selected,
  onChange,
  readOnly = false,
  canGrant = () => true,
  overrideOf,
}: PermissionMatrixProps) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const byCode = useMemo(() => new Map(catalog.map((p) => [p.code, p])), [catalog]);

  const q = search.trim().toLowerCase();
  const groups = useMemo(
    () =>
      groupCatalog(catalog)
        .map((g) => ({
          ...g,
          modules: g.modules.filter(
            (m) =>
              !q ||
              [m.module, m.labelEn, m.labelBn, g.group, ...m.permissions.flatMap((p) => [p.labelEn, p.labelBn])].some(
                (s) => s.toLowerCase().includes(q),
              ),
          ),
        }))
        .filter((g) => g.modules.length > 0),
    [catalog, q],
  );
  const visible = groups.flatMap((g) => g.modules.flatMap((m) => m.permissions.map((p) => p.code)));

  const set = (codes: string[], on: boolean) =>
    onChange(setCodes(catalog, selected, on ? codes.filter((c) => selected.has(c) || canGrant(c)) : codes, on));
  const isAll = (codes: string[]) => codes.length > 0 && codes.every((c) => selected.has(c));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.userAccess.matrix.search', 'Search module or action')}
            aria-label={t('admin.userAccess.matrix.search', 'Search module or action')}
            className="min-h-10 pl-9"
          />
        </div>
        {readOnly ? null : (
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => set(visible, true)}>
              {t('admin.userAccess.matrix.selectAll', 'Select all')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => set(visible, false)}>
              {t('admin.userAccess.matrix.clear', 'Clear')}
            </Button>
          </div>
        )}
      </div>

      {groups.length === 0 ? (
        <EmptyState title={t('admin.userAccess.matrix.noMatch', 'No matching permissions')} />
      ) : (
        groups.map((g) => {
          const codes = g.modules.flatMap((m) => m.permissions.map((p) => p.code));
          return (
            <section key={g.group} className="border-border/60 overflow-hidden rounded-xl border">
              <header className="bg-muted/40 flex items-center justify-between gap-3 px-4 py-2">
                <h3 className="text-sm font-bold">{groupLabel(t, g.group)}</h3>
                <label className="text-muted-foreground flex items-center gap-2 text-xs">
                  <Checkbox
                    checked={isAll(codes)}
                    disabled={readOnly}
                    onCheckedChange={(on) => set(codes, Boolean(on))}
                    aria-label={t('admin.userAccess.matrix.selectGroup', 'Select all in {name}', {
                      name: groupLabel(t, g.group),
                    })}
                  />
                  {t('admin.userAccess.matrix.selectAll', 'Select all')}
                </label>
              </header>
              <ul className="divide-border/50 divide-y">
                {g.modules.map((m) => {
                  const rowCodes = m.permissions.map((p) => p.code);
                  const name = moduleLabel(locale, m);
                  return (
                    <li key={m.module} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-start">
                      <label className="flex w-56 shrink-0 items-center gap-2 text-sm font-semibold">
                        <Checkbox
                          checked={isAll(rowCodes)}
                          disabled={readOnly}
                          onCheckedChange={(on) => set(rowCodes, Boolean(on))}
                          aria-label={t('admin.userAccess.matrix.selectRow', 'Select all in {name}', { name })}
                        />
                        {name}
                      </label>
                      <div className="flex flex-1 flex-wrap gap-2">
                        {m.permissions.map((p) => {
                          const checked = selected.has(p.code);
                          const override = overrideOf?.(p.code) ?? null;
                          const needs = p.dependsOn
                            .map((d) => byCode.get(d))
                            .filter((d): d is CatalogPermission => Boolean(d))
                            .map((d) => actionLabel(locale, d))
                            .join(', ');
                          return (
                            <label
                              key={p.code}
                              className={cn(
                                'border-border/60 flex min-h-9 items-center gap-2 rounded-lg border px-2.5 text-xs transition-colors duration-200 ease-out',
                                checked && 'border-primary/40 bg-primary/5',
                              )}
                            >
                              <Checkbox
                                checked={checked}
                                disabled={readOnly || (!checked && !canGrant(p.code))}
                                onCheckedChange={(on) => set([p.code], Boolean(on))}
                                aria-label={`${name}: ${actionLabel(locale, p)}`}
                              />
                              <span>{actionLabel(locale, p)}</span>
                              {needs ? (
                                <span className="text-muted-foreground">
                                  {t('admin.userAccess.matrix.needs', 'needs {list}', { list: needs })}
                                </span>
                              ) : null}
                              {override ? (
                                <Badge variant={override === 'grant' ? 'default' : 'destructive'} className="text-xs">
                                  {override === 'grant'
                                    ? t('admin.userAccess.source.grant', 'Granted')
                                    : t('admin.userAccess.source.deny', 'Denied')}
                                </Badge>
                              ) : null}
                            </label>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
