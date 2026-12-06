'use client';

import { useMemo } from 'react';
import type { LegacyTable } from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function FacetFilter<TData extends RowData>({
  id,
  table,
  columnId,
  title,
  options,
}: {
  id: string;
  table: LegacyTable<TData>;
  columnId: string;
  title: string;
  options?: string[];
}) {
  const t = useTranslations();
  const column = table.getColumn(columnId);
  const selected = (column?.getFilterValue() as string[] | undefined) ?? [];

  const uniqueValues = useMemo(() => {
    if (options?.length) return [...options].sort();
    if (!column) return [];
    return Array.from(column.getFacetedUniqueValues().keys()).map(String).sort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options]);

  const counts = column?.getFacetedUniqueValues() ?? new Map();

  const handleChange = (checked: boolean, value: string) => {
    const next = selected.slice();
    if (checked) next.push(value);
    else {
      const index = next.indexOf(value);
      if (index > -1) next.splice(index, 1);
    }
    column?.setFilterValue(next.length ? next : undefined);
  };

  if (!column || uniqueValues.length === 0) return null;

  return (
    <Popover>
      <PopoverTrigger type="button" className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}>
        <Filter className="-ms-1 opacity-60" size={16} strokeWidth={2} aria-hidden />
        {title}
        {selected.length > 0 ? (
          <span className="border-border bg-background text-muted-foreground/70 ms-1 -me-1 inline-flex h-5 max-h-full items-center rounded border px-1 font-[inherit] text-xs font-medium">
            {selected.length}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent className="min-w-40 p-3" align="start">
        <div className="space-y-3">
          <div className="text-muted-foreground text-xs font-medium">
            {t('common.table.filters', 'Filters')}
          </div>
          <div className="space-y-3">
            {uniqueValues.map((value, i) => (
              <div key={value} className="flex items-center gap-2">
                <Checkbox
                  id={`${id}-${columnId}-${i}`}
                  checked={selected.includes(value)}
                  onCheckedChange={(checked) => handleChange(checked === true, value)}
                />
                <Label
                  htmlFor={`${id}-${columnId}-${i}`}
                  className="flex grow justify-between gap-2 font-normal"
                >
                  {value}
                  <span className="text-muted-foreground ms-2 text-xs">
                    {counts.get(value) ?? counts.get(value as never) ?? ''}
                  </span>
                </Label>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
