'use client';

import { useRef } from 'react';
import type { LegacyTable } from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { CircleX, ListFilter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { Input } from '@/components/ui/input';
import type { ServerTableState } from '../lib/types';

/** Toolbar search: a debounced server search when `server.onSearchChange` is set, else a filter on `searchKey`. */
export function DataTableSearch<TData extends RowData>({
  id,
  table,
  server,
  searchKey,
  searchHint,
  serverSearch,
  setServerSearch,
}: {
  id: string;
  table: LegacyTable<TData>;
  server?: ServerTableState;
  searchKey?: string;
  searchHint: string;
  serverSearch: string;
  setServerSearch: (value: string) => void;
}) {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement>(null);

  return server?.onSearchChange ? (
    <div className="relative w-full sm:w-auto">
      <Input
        id={`${id}-search`}
        ref={inputRef}
        className={cn(
          'peer bg-background/70 border-border/70 h-9 w-full rounded-lg ps-9 text-xs shadow-2xs sm:min-w-64',
          serverSearch && 'pe-9',
        )}
        value={serverSearch}
        onChange={(e) => setServerSearch(e.target.value)}
        placeholder={searchHint}
        type="search"
        aria-label={searchHint}
      />
      <div className="text-muted-foreground/80 pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3">
        <ListFilter size={15} strokeWidth={2} aria-hidden />
      </div>
      {serverSearch ? (
        <button
          type="button"
          className="text-muted-foreground/80 hover:text-foreground absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-lg transition-colors"
          aria-label={t('common.table.clearSearch', 'Clear search')}
          onClick={() => {
            setServerSearch('');
            inputRef.current?.focus();
          }}
        >
          <CircleX size={15} strokeWidth={2} aria-hidden />
        </button>
      ) : null}
    </div>
  ) : searchKey ? (
    <div className="relative w-full sm:w-auto">
      <Input
        id={`${id}-search`}
        ref={inputRef}
        className={cn(
          'peer bg-background/70 border-border/70 h-9 w-full rounded-lg ps-9 text-xs shadow-2xs sm:min-w-64',
          Boolean(table.getColumn(searchKey)?.getFilterValue()) && 'pe-9',
        )}
        value={(table.getColumn(searchKey)?.getFilterValue() ?? '') as string}
        onChange={(e) => table.getColumn(searchKey)?.setFilterValue(e.target.value)}
        placeholder={searchHint}
        type="text"
        aria-label={searchHint}
      />
      <div className="text-muted-foreground/80 pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3 peer-disabled:opacity-50">
        <ListFilter size={15} strokeWidth={2} aria-hidden />
      </div>
      {Boolean(table.getColumn(searchKey)?.getFilterValue()) && (
        <button
          type="button"
          className="text-muted-foreground/80 hover:text-foreground focus-visible:outline-ring/70 absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-lg outline-offset-2 transition-colors focus-visible:outline focus-visible:outline-2"
          aria-label={t('common.table.clearFilter', 'Clear filter')}
          onClick={() => {
            table.getColumn(searchKey)?.setFilterValue('');
            inputRef.current?.focus();
          }}
        >
          <CircleX size={15} strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  ) : null;
}
