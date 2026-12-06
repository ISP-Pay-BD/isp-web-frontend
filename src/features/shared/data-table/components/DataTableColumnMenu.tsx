'use client';

import type { LegacyTable } from '@tanstack/react-table/legacy';
import type { RowData } from '@tanstack/react-table';
import { Columns3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** "Columns" dropdown: show / hide every hideable column. */
export function DataTableColumnMenu<TData extends RowData>({
  table,
}: {
  table: LegacyTable<TData>;
}) {
  const t = useTranslations();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'border-border/80 h-9 gap-1.5 text-xs',
        )}
      >
        <Columns3 className="h-3.5 w-3.5 opacity-70" aria-hidden />
        {t('common.table.columns', 'Columns')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs">
            {t('common.table.toggleColumns', 'Toggle columns')}
          </DropdownMenuLabel>
          {table
            .getAllColumns()
            .filter((column) => column.getCanHide())
            .map((column) => (
              <DropdownMenuCheckboxItem
                key={column.id}
                className="text-xs capitalize"
                checked={column.getIsVisible()}
                onCheckedChange={(value) => column.toggleVisibility(!!value)}
              >
                {typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id}
              </DropdownMenuCheckboxItem>
            ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
