'use client';

import { useMemo } from 'react';
import type { LegacyColumnDef, LegacyRow, LegacyTable } from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { Checkbox } from '@/components/ui/checkbox';
import type { useTranslations } from '@/i18n/locale-context';
import type { DataTableFacetFilter, SearchFilterFn } from '../lib/types';

function multiValueFilterFn<TData extends RowData>(
  row: LegacyRow<TData>,
  columnId: string,
  filterValue: string[],
) {
  if (!filterValue?.length) return true;
  const value = String(row.getValue(columnId) ?? '');
  return filterValue.includes(value);
}

interface TableColumnsOptions<TData extends RowData> {
  columns: LegacyColumnDef<TData, unknown>[];
  enableRowSelection: boolean;
  facetFilters: DataTableFacetFilter[];
  searchFilterFn?: SearchFilterFn<TData>;
  searchKey?: string;
  t: ReturnType<typeof useTranslations>;
}

/** The caller's columns with search/facet filter fns attached, plus a leading select column when rows are selectable. */
export function useTableColumns<TData extends RowData>({
  columns,
  enableRowSelection,
  facetFilters,
  searchFilterFn,
  searchKey,
  t,
}: TableColumnsOptions<TData>) {
  return useMemo(() => {
    const next = columns.map((col) => {
      const columnId =
        col.id ??
        ('accessorKey' in col && typeof col.accessorKey === 'string' ? col.accessorKey : undefined);

      if (searchKey && columnId === searchKey && searchFilterFn) {
        return { ...col, filterFn: searchFilterFn };
      }

      if (facetFilters.some((f) => f.columnId === columnId) && !col.filterFn) {
        return { ...col, filterFn: multiValueFilterFn };
      }

      return col;
    });

    if (!enableRowSelection) return next;

    const selectCol: LegacyColumnDef<TData, unknown> = {
      id: 'select',
      header: ({ table }: { table: LegacyTable<TData> }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label={t('common.table.selectAll', 'Select all')}
        />
      ),
      cell: ({ row }: { row: LegacyRow<TData> }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={t('common.table.selectRow', 'Select row')}
        />
      ),
      size: 38,
      minSize: 38,
      maxSize: 38,
      enableResizing: false,
      enableSorting: false,
      enableHiding: false,
    };

    return [selectCol, ...next];
  }, [columns, enableRowSelection, facetFilters, searchFilterFn, searchKey, t]);
}
