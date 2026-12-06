'use client';

import { Edit, Trash2, Users, Clock, Router, ChevronRight } from 'lucide-react';
import type { IspPackage } from '../types';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Can } from '@/components/shared/Can';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { priceOf, type CycleLabelMap, type StatusLabelFn } from './package-helpers';

interface PackageGridCardProps {
  pkg: IspPackage;
  cycleLabel: CycleLabelMap;
  statusLabel: StatusLabelFn;
  onSelect: (pkg: IspPackage) => void;
  onEdit: (pkg: IspPackage) => void;
  onDelete: (pkg: IspPackage) => void;
}

/** One package card in the grid view. */
export function PackageGridCard({
  pkg,
  cycleLabel,
  statusLabel,
  onSelect,
  onEdit,
  onDelete,
}: PackageGridCardProps) {
  const { t } = useLocale();
  return (
    <div
      onClick={() => onSelect(pkg)}
      className="border-border/60 bg-card/80 hover:border-primary/40 group relative flex cursor-pointer flex-col justify-between rounded-xl border p-5 backdrop-blur-md transition duration-200 hover:shadow-lg"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <Badge
              variant="secondary"
              className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold tracking-wider uppercase"
            >
              {cycleLabel[pkg.pricingType]}
            </Badge>
            <h3 className="text-foreground group-hover:text-primary mt-2 text-base font-bold transition-colors">
              {pkg.name}
            </h3>
            <div className="text-muted-foreground mt-0.5 font-mono text-xs">#{pkg.id}</div>
          </div>
          <Badge variant="outline" className="text-xs capitalize">
            {statusLabel(pkg.status)}
          </Badge>
        </div>

        <div className="bg-muted/20 border-border/50 group-hover:border-primary/20 mt-4 flex items-center justify-between rounded-xl border p-3 transition-colors">
          <div>
            <div className="text-muted-foreground text-xs">
              {t('admin.packages.page.bandwidth', 'Bandwidth')}
            </div>
            <div className="text-foreground font-mono text-xl font-black">
              {pkg.bandwidth || '—'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-muted-foreground text-xs">
              {t('admin.packages.page.price', 'Price')}
            </div>
            <div className="text-primary font-mono text-xl font-black">
              <CurrencyDisplay amount={priceOf(pkg)} />
            </div>
          </div>
        </div>

        <div className="text-muted-foreground mt-4 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-emerald-400" />{' '}
              {t('admin.packages.page.billingCycle', 'Billing Cycle')}
            </span>
            <span className="text-foreground font-semibold">{cycleLabel[pkg.pricingType]}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-purple-400" />{' '}
              {t('admin.packages.page.subscribers', 'Subscribers')}
            </span>
            <span className="text-foreground font-mono font-semibold">
              {formatCount(pkg.subscriberCount)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Router className="h-3.5 w-3.5 text-blue-400" />{' '}
              {t('admin.packages.page.mikrotikProfile', 'MikroTik Profile')}
            </span>
            <span className="text-muted-foreground max-w-[130px] truncate font-mono text-xs">
              {pkg.mikrotikProfile ?? '—'}
            </span>
          </div>
        </div>
      </div>

      <div
        className="border-border/50 mt-4 flex items-center justify-between border-t pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          size="sm"
          variant="outline"
          onClick={() => onSelect(pkg)}
          className="border-border/60 hover:bg-accent h-8 gap-1 text-xs"
        >
          {t('admin.packages.page.details', 'Details')} <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <div className="flex items-center gap-1">
          <Can menu="packages" action="update">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit(pkg)}
              className="hover:bg-primary/10 hover:text-primary h-8 px-2 text-xs"
            >
              <Edit className="mr-1 h-3.5 w-3.5" /> {t('admin.packages.page.edit', 'Edit')}
            </Button>
          </Can>
          <Can menu="packages" action="delete">
            <Button
              size="sm"
              variant="ghost"
              aria-label={t('admin.packages.page.deleteAria', 'Delete package')}
              onClick={() => onDelete(pkg)}
              className="text-destructive hover:bg-destructive/10 h-8 px-2 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Can>
        </div>
      </div>
    </div>
  );
}
