'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  ColumnFiltersState,
  PaginationState,
  RowSelectionState,
  SortingState,
} from '@tanstack/react-table';
import { useSearchParams } from 'next/navigation';
import { readTableUrlState } from '../lib/url-state';
import type { DataTableFacetFilter, ServerTableState, VisibilityState } from '../lib/types';

type Updater<T> = T | ((old: T) => T);

interface DataTableStateOptions {
  urlState: boolean;
  server?: ServerTableState;
  searchKey?: string;
  facetFilters: DataTableFacetFilter[];
  initialSorting: SortingState;
  defaultPageSize: number;
  controlledSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
}

/**
 * Table state (filters, visibility, sizing, selection, sorting, pagination) seeded from the URL when `urlState` is
 * on, plus the server-mode wiring: page/size delegated to `server`, and the search input debounced into it.
 */
export function useDataTableState({
  urlState,
  server,
  searchKey,
  facetFilters,
  initialSorting,
  defaultPageSize,
  controlledSelection,
  onRowSelectionChange,
}: DataTableStateOptions) {
  const searchParams = useSearchParams();
  // Read the URL once, for the first render; later changes are written back by the effect below.
  const [fromUrl] = useState(() =>
    urlState ? readTableUrlState(new URLSearchParams(searchParams.toString())) : null,
  );
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(() => {
    if (!fromUrl) return [];
    const next: ColumnFiltersState = fromUrl.facets.filter((f) =>
      facetFilters.some((x) => x.columnId === f.id),
    );
    if (searchKey && !server && fromUrl.search) next.push({ id: searchKey, value: fromUrl.search });
    return next;
  });
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnSizing, setColumnSizing] = useState<Record<string, number>>({});
  const [localSelection, setLocalSelection] = useState<RowSelectionState>({});
  const rowSelection = controlledSelection ?? localSelection;
  const setRowSelection = (updater: Updater<RowSelectionState>) => {
    const next = typeof updater === 'function' ? updater(rowSelection) : updater;
    if (onRowSelectionChange) onRowSelectionChange(next);
    else setLocalSelection(next);
  };
  const [sorting, setSorting] = useState<SortingState>(
    fromUrl?.sorting.length ? fromUrl.sorting : initialSorting,
  );
  const [localPagination, setLocalPagination] = useState<PaginationState>({
    pageIndex: fromUrl ? fromUrl.page - 1 : 0,
    pageSize: fromUrl?.pageSize ?? defaultPageSize,
  });
  const pagination: PaginationState = server
    ? { pageIndex: Math.max(0, server.page - 1), pageSize: server.pageSize }
    : localPagination;
  const setPagination = (updater: Updater<PaginationState>) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater;
    if (!server) return setLocalPagination(next);
    if (next.pageSize !== pagination.pageSize) server.onPageSizeChange(next.pageSize);
    else if (next.pageIndex !== pagination.pageIndex) server.onPageChange(next.pageIndex + 1);
  };

  // Server search: local input state, debounced into the caller's query.
  const [serverSearch, setServerSearch] = useState(fromUrl?.search || (server?.search ?? ''));
  // Keep the latest callback in a ref so an inline `onSearchChange` doesn't
  // re-fire the search (and reset the page) on every parent render.
  const onServerSearchChangeRef = useRef(server?.onSearchChange);
  useEffect(() => {
    onServerSearchChangeRef.current = server?.onSearchChange;
  });
  const [emittedSearch, setEmittedSearch] = useState(() =>
    (fromUrl?.search || server?.search || '').trim(),
  );
  const lastEmittedSearch = useRef(emittedSearch);
  const serverRef = useRef(server);
  useEffect(() => {
    serverRef.current = server;
  });

  // URL -> caller (server mode, once): hand the URL's search / size / page to the page that owns them.
  useEffect(() => {
    if (!fromUrl || !serverRef.current) return;
    const srv = serverRef.current;
    if (fromUrl.search) {
      lastEmittedSearch.current = fromUrl.search.trim();
      setEmittedSearch(fromUrl.search.trim());
      srv.onSearchChange?.(fromUrl.search.trim());
    }
    if (fromUrl.pageSize && fromUrl.pageSize !== srv.pageSize)
      srv.onPageSizeChange(fromUrl.pageSize);
    if (fromUrl.page > 1) srv.onPageChange(fromUrl.page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const next = serverSearch.trim();
    if (next === lastEmittedSearch.current) return;
    const timer = setTimeout(() => {
      lastEmittedSearch.current = next;
      setEmittedSearch(next);
      onServerSearchChangeRef.current?.(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [serverSearch]);

  return {
    columnFilters,
    setColumnFilters,
    columnVisibility,
    setColumnVisibility,
    columnSizing,
    setColumnSizing,
    rowSelection,
    setRowSelection,
    sorting,
    setSorting,
    pagination,
    setPagination,
    setLocalPagination,
    serverSearch,
    setServerSearch,
    emittedSearch,
  };
}
