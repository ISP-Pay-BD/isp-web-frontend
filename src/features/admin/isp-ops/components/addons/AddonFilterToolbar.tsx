'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslations } from '@/i18n/locale-context';
import { ADDON_CATEGORIES, type AddonCategory } from '../../catalog.types';
import { categoryLabel, type CategoryFilter, type StatusFilter } from './addon-helpers';

interface AddonFilterToolbarProps {
  searchInput: string;
  onSearchInputChange: (v: string) => void;
  categoryFilter: CategoryFilter;
  onCategoryFilterChange: (v: CategoryFilter) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (v: StatusFilter) => void;
}

export function AddonFilterToolbar({
  searchInput,
  onSearchInputChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
}: AddonFilterToolbarProps) {
  const t = useTranslations();
  return (
    <div className="border-border/60 bg-card/60 flex flex-col gap-3 rounded-xl border p-3.5 shadow-sm backdrop-blur-sm md:flex-row md:items-center md:justify-between">
      <div className="relative max-w-md flex-1">
        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          placeholder={t('admin.ops.addons.search', 'Search add-ons by title or description...')}
          aria-label={t('admin.ops.addons.search', 'Search add-ons by title or description...')}
          value={searchInput}
          onChange={(e) => onSearchInputChange(e.target.value)}
          className="bg-background/80 h-9 pl-9 text-xs"
        />
        {searchInput && (
          <button
            onClick={() => onSearchInputChange('')}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
            aria-label={t('admin.customers.list.clearSearch', 'Clear search')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={categoryFilter}
          onValueChange={(v) => onCategoryFilterChange((v as CategoryFilter) || 'all')}
        >
          <SelectTrigger
            aria-label={t('admin.ops.addons.filterCategory', 'Filter by category')}
            className="bg-background/80 h-9 w-[200px] text-xs"
          >
            <SelectValue>
              {(v: string | null) =>
                v && v !== 'all'
                  ? categoryLabel(t, v as AddonCategory)
                  : t('admin.ops.addons.allCategories', 'All Categories')
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="text-xs">
            <SelectItem value="all">
              {t('admin.ops.addons.allCategories', 'All Categories')}
            </SelectItem>
            {ADDON_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {categoryLabel(t, c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v) => onStatusFilterChange((v as StatusFilter) || 'all')}
        >
          <SelectTrigger
            aria-label={t('admin.ops.addons.filterStatus', 'Filter by status')}
            className="bg-background/80 h-9 w-[160px] text-xs"
          >
            <SelectValue>
              {(v: string | null) =>
                v === 'active'
                  ? t('admin.ops.addons.activeOnly', 'Active Only')
                  : v === 'inactive'
                    ? t('admin.ops.addons.disabledOnly', 'Disabled Only')
                    : t('admin.ops.addons.allStatus', 'All Status')
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="text-xs">
            <SelectItem value="all">{t('admin.ops.addons.allStatus', 'All Status')}</SelectItem>
            <SelectItem value="active">
              {t('admin.ops.addons.activeOnly', 'Active Only')}
            </SelectItem>
            <SelectItem value="inactive">
              {t('admin.ops.addons.disabledOnly', 'Disabled Only')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
