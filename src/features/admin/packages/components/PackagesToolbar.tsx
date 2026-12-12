'use client';

import { LayoutGrid, List, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n/locale-context';
import type { usePackageSummary } from '../hooks/use-packages';
import type { PackageViewMode, StatusFilter, VisibilityFilter } from './package-helpers';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type PackageSummary = ReturnType<typeof usePackageSummary>['data'];

interface PackagesToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  visibilityFilter: VisibilityFilter;
  onVisibilityFilterChange: (value: VisibilityFilter) => void;
  viewMode: PackageViewMode;
  onViewModeChange: (value: PackageViewMode) => void;
  summary: PackageSummary;
  kpi: (n: number | undefined) => number | string;
}

/** Control bar: search + status pills + view toggle. */
export function PackagesToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  visibilityFilter,
  onVisibilityFilterChange,
  viewMode,
  onViewModeChange,
  summary,
  kpi,
}: PackagesToolbarProps) {
  const { t } = useLocale();
  return (
    <div className="border-border/60 bg-card/60 flex flex-col justify-between gap-3 rounded-xl border p-3.5 shadow-sm backdrop-blur-sm sm:flex-row sm:items-center">
      <div className="relative max-w-md flex-1">
        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          placeholder={t('admin.packages.page.searchPlaceholder', 'Search by package name...')}
          aria-label={t('admin.packages.page.searchPlaceholder', 'Search by package name...')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="bg-background/80 h-9 pl-9 text-xs"
        />
        {search && (
          <button
            onClick={() => onSearchChange('')}
            aria-label={t('admin.packages.page.clearSearch', 'Clear search')}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="bg-muted/40 border-border/60 flex items-center gap-1 rounded-xl border p-1">
          {(
            [
              {
                key: 'all',
                label: t('admin.packages.page.pillAll', 'All ({n})', { n: kpi(summary?.total) }),
              },
              {
                key: 'active',
                label: t('admin.packages.page.pillActive', 'Active ({n})', {
                  n: kpi(summary?.active),
                }),
              },
              {
                key: 'inactive',
                label: t('admin.packages.page.pillInactive', 'Inactive ({n})', {
                  n: kpi(summary?.inactive),
                }),
              },
            ] as const
          ).map((pill) => (
            <Button
              key={pill.key}
              type="button"
              size="sm"
              variant={statusFilter === pill.key ? 'default' : 'ghost'}
              onClick={() => onStatusFilterChange(pill.key)}
              className={cn(
                'h-7 px-2.5 text-xs font-medium transition',
                statusFilter === pill.key
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {pill.label}
            </Button>
          ))}
        </div>

        <Select
          value={visibilityFilter}
          onValueChange={(v) => onVisibilityFilterChange((v as VisibilityFilter) || 'all')}
          items={{
            all: t('admin.packages.page.visAll', 'All Visibility'),
            visible: t('admin.packages.page.visibleShort', 'Visible'),
            hidden: t('admin.packages.page.hiddenShort', 'Hidden'),
          }}
        >
          <SelectTrigger aria-label={t('admin.packages.page.visibility', 'Customer Visibility')} className="h-9 min-w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('admin.packages.page.visAll', 'All Visibility')}</SelectItem>
            <SelectItem value="visible">{t('admin.packages.page.visibleShort', 'Visible')}</SelectItem>
            <SelectItem value="hidden">{t('admin.packages.page.hiddenShort', 'Hidden')}</SelectItem>
          </SelectContent>
        </Select>

        <div className="bg-muted/40 border-border/60 flex items-center rounded-xl border p-1">
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            className={cn(
              'rounded-lg p-1.5 transition-colors',
              viewMode === 'table'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
            title={t('admin.packages.page.tableView', 'Table View')}
            aria-label={t('admin.packages.page.tableView', 'Table View')}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            className={cn(
              'rounded-lg p-1.5 transition-colors',
              viewMode === 'grid'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
            title={t('admin.packages.page.gridView', 'Grid View')}
            aria-label={t('admin.packages.page.gridView', 'Grid View')}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
