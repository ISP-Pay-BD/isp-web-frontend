import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Package as PackageIcon, Edit, Trash2, Users } from 'lucide-react';
import type { IspPackage } from '../types';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Can } from '@/components/shared/Can';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCount } from '@/lib/format';
import type { useLocale } from '@/i18n/locale-context';
import { priceOf, type CycleLabelMap } from './package-helpers';

interface BuildPackageColumnsArgs {
  t: ReturnType<typeof useLocale>['t'];
  cycleLabel: CycleLabelMap;
  onSelect: (pkg: IspPackage) => void;
  onEdit: (pkg: IspPackage) => void;
  onDelete: (pkg: IspPackage) => void;
  selectedIds: string[];
  allVisibleSelected: boolean;
  onToggleAll: (checked: boolean) => void;
  onToggleOne: (id: string, checked: boolean) => void;
}

/** Table column definitions for the packages list (call inside a useMemo). */
export function buildPackageColumns({
  t,
  cycleLabel,
  onSelect,
  onEdit,
  onDelete,
  selectedIds,
  allVisibleSelected,
  onToggleAll,
  onToggleOne,
}: BuildPackageColumnsArgs): LegacyColumnDef<IspPackage, unknown>[] {
  return [
    {
      id: 'select',
      header: () => (
        <Checkbox
          aria-label={t('admin.packages.page.selectAll', 'Select all packages')}
          checked={allVisibleSelected}
          onCheckedChange={(checked) => onToggleAll(Boolean(checked))}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Checkbox
          aria-label={t('admin.packages.page.selectOne', 'Select {name}', { name: row.original.name })}
          checked={selectedIds.includes(row.original.id)}
          onCheckedChange={(checked) => onToggleOne(row.original.id, Boolean(checked))}
        />
      ),
    },
    {
      accessorKey: 'name',
      header: t('admin.packages.page.colName', 'Plan Name & ID'),
      enableHiding: false,
      meta: { mobile: 'title' },
      cell: ({ row }) => {
        const pkg = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary border-primary/20 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-bold">
              <PackageIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0 text-left">
              <button
                type="button"
                onClick={() => onSelect(pkg)}
                className="text-foreground hover:text-primary block text-left text-sm font-semibold transition-colors"
              >
                {pkg.name}
              </button>
              <div className="text-muted-foreground font-mono text-xs font-normal">#{pkg.id}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'bandwidth',
      header: t('admin.packages.page.bandwidth', 'Bandwidth'),
      cell: ({ row }) => (
        <span className="text-foreground font-mono text-sm font-bold">
          {row.original.bandwidth || '—'}
        </span>
      ),
    },
    {
      accessorKey: 'mikrotikProfile',
      header: t('admin.packages.page.mikrotikProfile', 'MikroTik Profile'),
      cell: ({ row }) => (
        <div className="text-muted-foreground max-w-[160px] truncate font-mono text-xs">
          {row.original.mikrotikProfile ?? '—'}
        </div>
      ),
    },
    {
      id: 'price',
      header: t('admin.packages.page.price', 'Price'),
      accessorFn: priceOf,
      cell: ({ row }) => {
        const pkg = row.original;
        return (
          <div className="font-mono">
            <div className="text-primary text-sm font-bold">
              <CurrencyDisplay amount={priceOf(pkg)} />
            </div>
            {pkg.sellingPrice !== null && pkg.sellingPrice !== pkg.price && (
              <div className="text-muted-foreground text-xs font-normal">
                {t('admin.packages.page.base', 'base')} <CurrencyDisplay amount={pkg.price} />
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'pricingType',
      header: t('admin.packages.page.colCycle', 'Cycle'),
      cell: ({ row }) => (
        <span className="text-muted-foreground">{cycleLabel[row.original.pricingType]}</span>
      ),
    },
    {
      accessorKey: 'subscriberCount',
      header: t('admin.packages.page.subscribers', 'Subscribers'),
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Users className="text-muted-foreground h-3.5 w-3.5" />
          <span className="text-foreground font-mono font-semibold">
            {formatCount(row.original.subscriberCount)}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('admin.customers.list.statusLabel', 'Status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'visibility',
      header: t('admin.packages.page.visibility', 'Customer Visibility'),
      cell: ({ row }) => (
        <Badge variant="outline" tone={row.original.visibility === 'hidden' ? 'warning' : 'success'} className="text-xs">
          {row.original.visibility === 'hidden'
            ? t('admin.packages.page.hiddenShort', 'Hidden')
            : t('admin.packages.page.visibleShort', 'Visible')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: t('admin.customers.list.colActions', 'Actions'),
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Can menu="packages" action="update">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('admin.packages.page.editAria', 'Edit package')}
              className="hover:bg-primary/10 hover:text-primary h-7 w-7"
              onClick={() => onEdit(row.original)}
            >
              <Edit className="h-3.5 w-3.5" />
            </Button>
          </Can>
          <Can menu="packages" action="delete">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('admin.packages.page.deleteAria', 'Delete package')}
              className="text-destructive hover:bg-destructive/10 h-7 w-7"
              onClick={() => onDelete(row.original)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        </div>
      ),
    },
  ];
}
