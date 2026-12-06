'use client';

import type { LegacyReactTable } from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from '@/i18n/locale-context';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EntriesSummary } from '@/components/shared/EntriesSummary';

/** Bottom bar of the table card: rows-per-page select, "x–y of n" summary and first/prev/next/last buttons. */
export function DataTablePagination<TData extends RowData>({
  id,
  table,
  pageSizeOptions,
}: {
  id: string;
  table: LegacyReactTable<TData>;
  pageSizeOptions: readonly number[];
}) {
  const t = useTranslations();

  return (
    <div className="border-border/70 bg-muted/20 flex flex-wrap items-center justify-between gap-4 border-t p-3.5 text-xs">
      <div className="flex items-center gap-2.5">
        <Label
          htmlFor={`${id}-page-size`}
          className="text-muted-foreground text-xs whitespace-nowrap"
        >
          {t('common.table.rowsPerPage', 'Rows per page:')}
        </Label>
        <Select
          value={String(table.getState().pagination.pageSize)}
          onValueChange={(value) => {
            if (value) table.setPageSize(Number(value));
          }}
        >
          <SelectTrigger
            id={`${id}-page-size`}
            className="bg-background border-border/70 h-8 w-[72px] font-mono text-xs font-semibold shadow-2xs"
          >
            <SelectValue placeholder="10" />
          </SelectTrigger>
          <SelectContent align="start">
            {pageSizeOptions.map((pageSize) => (
              <SelectItem key={pageSize} value={String(pageSize)} className="font-mono text-xs">
                {pageSize}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="text-muted-foreground font-mono text-xs">
        <EntriesSummary
          from={
            table.getRowCount() === 0
              ? 0
              : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1
          }
          to={Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            table.getRowCount(),
          )}
          total={table.getRowCount()}
        />
      </div>

      <Pagination className="mx-0 w-auto">
        <PaginationContent className="gap-1">
          <PaginationItem>
            <Button
              size="icon"
              variant="outline"
              className="border-border/70 hover:bg-primary/10 hover:text-primary h-8 w-8 text-xs disabled:pointer-events-none disabled:opacity-40"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label={t('common.table.firstPage', 'First page')}
            >
              <ChevronFirst className="h-3.5 w-3.5" />
            </Button>
          </PaginationItem>
          <PaginationItem>
            <Button
              size="icon"
              variant="outline"
              className="border-border/70 hover:bg-primary/10 hover:text-primary h-8 w-8 text-xs disabled:pointer-events-none disabled:opacity-40"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label={t('common.table.previousPage', 'Previous page')}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
          </PaginationItem>
          <PaginationItem>
            <span className="text-foreground px-2 font-mono text-xs font-semibold">
              {t('common.table.pageOf', 'Page {page} of {pages}', {
                page: table.getState().pagination.pageIndex + 1,
                pages: Math.max(1, table.getPageCount()),
              })}
            </span>
          </PaginationItem>
          <PaginationItem>
            <Button
              size="icon"
              variant="outline"
              className="border-border/70 hover:bg-primary/10 hover:text-primary h-8 w-8 text-xs disabled:pointer-events-none disabled:opacity-40"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label={t('common.table.nextPage', 'Next page')}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </PaginationItem>
          <PaginationItem>
            <Button
              size="icon"
              variant="outline"
              className="border-border/70 hover:bg-primary/10 hover:text-primary h-8 w-8 text-xs disabled:pointer-events-none disabled:opacity-40"
              onClick={() => table.lastPage()}
              disabled={!table.getCanNextPage()}
              aria-label={t('common.table.lastPage', 'Last page')}
            >
              <ChevronLast className="h-3.5 w-3.5" />
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
