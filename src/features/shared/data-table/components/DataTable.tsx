'use client';

import { useId } from 'react';
import {
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
} from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTranslations } from '@/i18n/locale-context';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@/lib/constants/status';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import type { DataTableProps } from '../lib/types';
import { useTableLayoutMode } from '../hooks/useTableLayoutMode';
import { useDataTableState } from '../hooks/useDataTableState';
import { useTableColumns } from '../hooks/useTableColumns';
import { useResetPageOnChange, useTableUrlSync } from '../hooks/useTableSync';
import { DataTableSearch } from './DataTableSearch';
import { FacetFilter } from './DataTableFacetFilter';
import { DataTableColumnMenu } from './DataTableColumnMenu';
import { DataTableLayoutToggle } from './DataTableLayoutToggle';
import { DataTableDeleteSelected } from './DataTableDeleteSelected';
import { DataTableView } from './DataTableGrid';
import { DataTablePagination } from './DataTablePagination';
import '../column-meta';

export type { DataTableFacetFilter, DataTableProps, ServerTableState } from '../lib/types';

export function DataTable<TData extends RowData>({
  columns,
  data,
  isLoading,
  emptyTitle,
  emptyDescription,
  className,
  searchKey,
  searchPlaceholder,
  searchFilterFn,
  facetFilters = [],
  enableColumnVisibility = true,
  enableRowSelection = false,
  enableColumnResizing = true,
  columnResizeMode = 'onChange',
  onDeleteSelected,
  toolbarActions,
  stickyLastColumn = false,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  getRowId,
  initialSorting = [],
  enableLayoutToggle = true,
  defaultLayoutMode = 'full',
  server,
  urlState = false,
  rowSelection: controlledSelection,
  onRowSelectionChange,
}: DataTableProps<TData>) {
  const id = useId();
  const t = useTranslations();
  const searchHint = searchPlaceholder ?? t('common.table.filterPlaceholder', 'Filter...');
  const { layoutMode, handleLayoutModeToggle } = useTableLayoutMode(defaultLayoutMode);
  const isMobile = useIsMobile();
  const {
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
  } = useDataTableState({
    urlState,
    server,
    searchKey,
    facetFilters,
    initialSorting,
    defaultPageSize,
    controlledSelection,
    onRowSelectionChange,
  });

  const tableColumns = useTableColumns({
    columns,
    enableRowSelection,
    facetFilters,
    searchFilterFn,
    searchKey,
    t,
  });

  const table = useLegacyTable({
    data,
    columns: tableColumns,
    getRowId,
    state: {
      sorting,
      pagination,
      columnFilters,
      columnVisibility,
      rowSelection,
      columnSizing,
    },
    enableRowSelection,
    enableColumnResizing,
    columnResizeMode,
    onColumnSizingChange: setColumnSizing,
    defaultColumn: {
      minSize: 40,
      maxSize: 1000,
    },
    enableSortingRemoval: false,
    manualPagination: Boolean(server),
    rowCount: server?.total,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  useResetPageOnChange({ columnFilters, data, server, setLocalPagination });
  useTableUrlSync({
    urlState,
    server,
    searchKey,
    emittedSearch,
    columnFilters,
    sorting,
    pagination,
    defaultPageSize,
    initialSorting,
  });

  const selectedCount = table.getSelectedRowModel().rows.length;

  const handleDeleteSelected = () => {
    if (!onDeleteSelected) return;
    onDeleteSelected(table.getSelectedRowModel().rows.map((r) => r.original));
    table.resetRowSelection();
  };

  if (isLoading) return <TableSkeleton />;

  return (
    <div
      className={cn(
        'space-y-4',
        enableLayoutToggle && layoutMode === 'centered' ? 'mx-auto max-w-6xl' : 'w-full',
        className,
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full flex-wrap items-center gap-2.5 md:w-auto">
          <DataTableSearch
            id={id}
            table={table}
            server={server}
            searchKey={searchKey}
            searchHint={searchHint}
            serverSearch={serverSearch}
            setServerSearch={setServerSearch}
          />

          {facetFilters.map((facet) => (
            <FacetFilter
              key={facet.columnId}
              id={id}
              table={table}
              columnId={facet.columnId}
              title={facet.title}
              options={facet.options}
            />
          ))}

          {enableColumnVisibility && !isMobile ? <DataTableColumnMenu table={table} /> : null}

          {enableLayoutToggle && !isMobile && (
            <DataTableLayoutToggle layoutMode={layoutMode} onChange={handleLayoutModeToggle} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enableRowSelection && onDeleteSelected && selectedCount > 0 ? (
            <DataTableDeleteSelected
              selectedCount={selectedCount}
              onConfirm={handleDeleteSelected}
            />
          ) : null}
          {toolbarActions}
        </div>
      </div>

      {/* Table Container Card */}
      <div className="border-border/70 bg-card ring-border/50 overflow-hidden rounded-xl border shadow-2xs ring-1">
        <DataTableView
          table={table}
          isMobile={isMobile}
          columnCount={tableColumns.length}
          enableColumnResizing={enableColumnResizing}
          stickyLastColumn={stickyLastColumn}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />

        {/* Integrated Bottom Pagination */}
        <DataTablePagination id={id} table={table} pageSizeOptions={pageSizeOptions} />
      </div>
    </div>
  );
}
