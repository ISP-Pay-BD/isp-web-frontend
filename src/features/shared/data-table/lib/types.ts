import type { ReactNode } from 'react';
import type { LegacyColumnDef, LegacyRow } from '@tanstack/react-table/legacy';
import type { RowData, RowSelectionState, SortingState } from '@tanstack/react-table';

export type VisibilityState = Record<string, boolean>;
export type SearchFilterFn<TData extends RowData> = (
  row: LegacyRow<TData>,
  columnId: string,
  filterValue: unknown,
) => boolean;

export type DataTableFacetFilter = {
  columnId: string;
  title: string;
  /** Prefixed options; falls back to faceted unique values when omitted */
  options?: string[];
};

export interface DataTableProps<TData extends RowData> {
  columns: LegacyColumnDef<TData, unknown>[];
  data: TData[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  /** Column id used for the toolbar search input */
  searchKey?: string;
  searchPlaceholder?: string;
  /** Optional multi-column / custom search filter on `searchKey` */
  searchFilterFn?: SearchFilterFn<TData>;
  facetFilters?: DataTableFacetFilter[];
  enableColumnVisibility?: boolean;
  enableRowSelection?: boolean;
  /** Enable column drag-to-resize across all columns. Defaults to true. */
  enableColumnResizing?: boolean;
  /** Live resizing mode ('onChange' live while dragging or 'onEnd' on release). Defaults to 'onChange'. */
  columnResizeMode?: 'onChange' | 'onEnd';
  onDeleteSelected?: (rows: TData[]) => void;
  toolbarActions?: ReactNode;
  /** Keep the last column (row actions) in view while the table scrolls sideways. */
  stickyLastColumn?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  getRowId?: (originalRow: TData, index: number) => string;
  initialSorting?: SortingState;
  /** Enable table container centering vs edge-to-edge full width switcher */
  enableLayoutToggle?: boolean;
  defaultLayoutMode?: 'full' | 'centered';
  /**
   * Server-driven pagination (+ optional search). When set, `data` is the
   * current page only and page/search changes are delegated to the caller.
   */
  server?: ServerTableState;
  /**
   * Keep search, page, page size, sort and facet filters in the URL (`?q=&page=&size=&sort=&f_<column>=`), so Back,
   * refresh and shared links return to the same view. Other query params on the page are left alone.
   */
  urlState?: boolean;
  /**
   * Controlled row selection (`{ [rowId]: true }`, ids from `getRowId`). Lets a page keep a selection while the
   * user pages through a server-paginated list.
   */
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
}

export interface ServerTableState {
  /** 1-based page */
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  /** Controlled search value; `onSearchChange` is debounced by the table */
  search?: string;
  onSearchChange?: (search: string) => void;
}

export type TableLayoutMode = 'full' | 'centered';
