'use client';

import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { ColumnFiltersState, PaginationState, SortingState } from '@tanstack/react-table';
import { replaceQuery } from '@/hooks/use-url-state';
import { writeTableUrlState } from '../lib/url-state';
import type { ServerTableState } from '../lib/types';

/** Client mode: jump back to the first page whenever the filters or the data change. */
export function useResetPageOnChange<TData>({
  columnFilters,
  data,
  server,
  setLocalPagination,
}: {
  columnFilters: ColumnFiltersState;
  data: TData[];
  server?: ServerTableState;
  setLocalPagination: Dispatch<SetStateAction<PaginationState>>;
}) {
  // Reset page index when filters or data change
  const prevFiltersRef = useRef({ columnFilters, data });
  useEffect(() => {
    if (server) return; // server owns the page index
    const prev = prevFiltersRef.current;
    if (prev.columnFilters !== columnFilters || prev.data !== data) {
      setLocalPagination((p) => ({ ...p, pageIndex: 0 }));
      prevFiltersRef.current = { columnFilters, data };
    }
  }, [columnFilters, data, server, setLocalPagination]);
}

/** Table -> URL: mirror search, page, page size, sort and facet filters into the query string when `urlState` is on. */
export function useTableUrlSync({
  urlState,
  server,
  searchKey,
  emittedSearch,
  columnFilters,
  sorting,
  pagination,
  defaultPageSize,
  initialSorting,
}: {
  urlState: boolean;
  server?: ServerTableState;
  searchKey?: string;
  emittedSearch: string;
  columnFilters: ColumnFiltersState;
  sorting: SortingState;
  pagination: PaginationState;
  defaultPageSize: number;
  initialSorting: SortingState;
}) {
  // Table -> URL: skip the first pass (the URL was just read), then mirror every change.
  const urlWritten = useRef(false);
  const serverPageSizeAtMount = useRef(server?.pageSize);
  const urlSearch = server
    ? emittedSearch
    : String(columnFilters.find((f) => f.id === searchKey)?.value ?? '');
  const urlFacets = JSON.stringify(columnFilters.filter((f) => f.id !== searchKey));
  const urlSort = JSON.stringify(sorting);
  const urlPage = pagination.pageIndex + 1;
  const urlPageSize = pagination.pageSize;
  useEffect(() => {
    if (!urlState) return;
    if (!urlWritten.current) {
      urlWritten.current = true;
      return;
    }
    replaceQuery((params) =>
      writeTableUrlState(
        params,
        {
          search: urlSearch,
          page: urlPage,
          pageSize: urlPageSize,
          sorting: JSON.parse(urlSort),
          facets: JSON.parse(urlFacets),
        },
        {
          pageSize: server ? (serverPageSizeAtMount.current ?? defaultPageSize) : defaultPageSize,
          sorting: initialSorting,
        },
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlState, urlSearch, urlFacets, urlSort, urlPage, urlPageSize]);
}
