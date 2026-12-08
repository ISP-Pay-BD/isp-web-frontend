'use client';

import type { LegacyTable } from '@tanstack/react-table/legacy';
import { flexRender, type RowData } from '@tanstack/react-table';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DataTableCards } from './DataTableCards';
import '../column-meta';

/** Desktop table: sticky header, rows, and the empty row when there is nothing to show. */
export function DataTableGrid<TData extends RowData>({
  table,
  columnCount,
  enableColumnResizing,
  stickyLastColumn,
  emptyTitle,
  emptyDescription,
}: {
  table: LegacyTable<TData>;
  columnCount: number;
  enableColumnResizing: boolean;
  stickyLastColumn?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const t = useTranslations();

  return (
    <div>
      <Table
        containerClassName="md:max-h-[calc(100dvh-15rem)]"
        style={{
          width: table.getTotalSize(),
          minWidth: '100%',
        }}
      >
        <TableHeader className="bg-muted sticky top-0 z-10 shadow-[0_1px_0_var(--border)]">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-border/80 bg-muted/40 hover:bg-muted/40 border-b"
            >
              {headerGroup.headers.map((header, index) => (
                <TableHead
                  key={header.id}
                  aria-sort={
                    header.column.getIsSorted() === 'asc'
                      ? 'ascending'
                      : header.column.getIsSorted() === 'desc'
                        ? 'descending'
                        : header.column.getCanSort()
                          ? 'none'
                          : undefined
                  }
                  style={{
                    width: `${header.getSize()}px`,
                    minWidth: `${header.column.columnDef.minSize ?? 40}px`,
                  }}
                  className={cn(
                    'group/th text-muted-foreground relative h-10 overflow-hidden text-xs font-semibold tracking-wide uppercase select-none',
                    stickyLastColumn && index === headerGroup.headers.length - 1 && 'bg-muted sticky right-0 z-10',
                  )}
                >
                  {header.isPlaceholder ? null : header.column.getCanSort() ? (
                    <div
                      className={cn(
                        'flex h-full cursor-pointer items-center justify-between gap-2 pr-2.5 select-none',
                      )}
                      onClick={header.column.getToggleSortingHandler()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          header.column.getToggleSortingHandler()?.(e);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                    >
                      <div className="truncate">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </div>
                      {{
                        asc: (
                          <ChevronUp
                            className="shrink-0 opacity-60"
                            size={14}
                            strokeWidth={2}
                            aria-hidden
                          />
                        ),
                        desc: (
                          <ChevronDown
                            className="shrink-0 opacity-60"
                            size={14}
                            strokeWidth={2}
                            aria-hidden
                          />
                        ),
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  ) : (
                    <div className="truncate pr-2.5">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </div>
                  )}

                  {enableColumnResizing && header.column.getCanResize() ? (
                    <div
                      onDoubleClick={() => header.column.resetSize()}
                      onMouseDown={header.getResizeHandler()}
                      onTouchStart={header.getResizeHandler()}
                      className={cn(
                        'group/resizer absolute top-0 right-0 z-20 flex h-full w-2.5 cursor-col-resize touch-none items-center justify-center select-none',
                        header.column.getIsResizing()
                          ? 'opacity-100'
                          : 'opacity-0 group-hover/th:opacity-60 hover:opacity-100',
                      )}
                      onClick={(e) => e.stopPropagation()}
                      title={t('common.table.resizeHint', 'Drag to resize · Double click to reset')}
                    >
                      <div
                        className={cn(
                          'h-4 w-[1.5px] rounded-full transition-colors',
                          header.column.getIsResizing()
                            ? 'bg-primary h-full w-[2px] rounded-none'
                            : 'bg-border/90 group-hover/resizer:bg-primary/80',
                        )}
                      />
                    </div>
                  ) : null}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody className="divide-border/60 divide-y">
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && 'selected'}
                className="hover:bg-muted/30 transition-colors duration-150 ease-out"
              >
                {row.getVisibleCells().map((cell, index, cells) => (
                  <TableCell
                    key={cell.id}
                    style={{
                      width: `${cell.column.getSize()}px`,
                      minWidth: `${cell.column.columnDef.minSize ?? 40}px`,
                    }}
                    className={cn(
                      'overflow-hidden px-3.5 py-3 text-xs',
                      stickyLastColumn && index === cells.length - 1 && 'bg-card sticky right-0 shadow-[-1px_0_0_var(--border)]',
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columnCount} className="h-32 text-center">
                <div className="mx-auto max-w-sm space-y-1.5">
                  <p className="text-foreground text-sm font-semibold">
                    {emptyTitle ?? t('common.noResults', 'No results.')}
                  </p>
                  {emptyDescription ? (
                    <p className="text-muted-foreground text-xs">{emptyDescription}</p>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/** Body of the table card: phone cards (or the phone empty state) on mobile, the grid on desktop. */
export function DataTableView<TData extends RowData>({
  table,
  isMobile,
  columnCount,
  enableColumnResizing,
  stickyLastColumn,
  emptyTitle,
  emptyDescription,
}: {
  table: LegacyTable<TData>;
  isMobile: boolean;
  columnCount: number;
  enableColumnResizing: boolean;
  stickyLastColumn?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (isMobile && !table.getRowModel().rows?.length) {
    return (
      <div className="space-y-1.5 px-6 py-12 text-center">
        <p className="text-foreground text-sm font-semibold">{emptyTitle}</p>
        {emptyDescription ? (
          <p className="text-muted-foreground text-sm">{emptyDescription}</p>
        ) : null}
      </div>
    );
  }
  if (isMobile) return <DataTableCards table={table} />;
  return (
    <DataTableGrid
      table={table}
      columnCount={columnCount}
      enableColumnResizing={enableColumnResizing}
      stickyLastColumn={stickyLastColumn}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
    />
  );
}
