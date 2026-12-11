'use client';

import { ArrowRight, Eye, MoreVertical, Pencil, Sliders, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { formatBdtWithSymbol } from '@/lib/format';
import type { Addon } from '../../catalog.types';
import { categoryConfig, categoryLabel } from './addon-helpers';
import { Can } from '@/components/shared/Can';

interface AddonProductCardProps {
  addon: Addon;
  onInspect: (a: Addon) => void;
  onEdit: (a: Addon) => void;
  onToggleStatus: (a: Addon) => void;
  onDelete: (a: Addon) => void;
}

export function AddonProductCard({
  addon,
  onInspect,
  onEdit,
  onToggleStatus,
  onDelete,
}: AddonProductCardProps) {
  const t = useTranslations();
  const cfg = categoryConfig[addon.category];
  const Icon = cfg.icon;
  return (
    <Card
      className={cn(
        'group border-border/70 bg-card/60 hover:border-primary/50 hover:bg-card/90 relative cursor-pointer overflow-hidden border shadow-sm transition duration-200',
        !addon.active && 'opacity-65',
      )}
      onClick={() => onInspect(addon)}
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className={cn('rounded-xl border p-2.5', cfg.bg, cfg.color, cfg.border)}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge
              variant="outline"
              tone={addon.active ? 'success' : 'neutral'}
              className="px-2 py-0.5 text-xs font-semibold"
            >
              {addon.active ? t('status.active', 'Active') : t('status.disabled', 'Disabled')}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger
                onClick={(e) => e.stopPropagation()}
                className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-7 w-7 items-center justify-center rounded-md focus-visible:outline-none"
                aria-label={t('admin.ops.addons.actions', 'Add-on actions')}
              >
                <MoreVertical className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="text-xs">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspect(addon);
                  }}
                >
                  <Eye className="mr-2 h-3.5 w-3.5" />{' '}
                  {t('admin.ops.addons.inspectDetails', 'Inspect Details')}
                </DropdownMenuItem>
                <Can code="Services.Manage">
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(addon);
                    }}
                  >
                    <Pencil className="mr-2 h-3.5 w-3.5" /> {t('common.edit', 'Edit')}
                  </DropdownMenuItem>
                </Can>
                <Can code="Services.Manage">
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStatus(addon);
                    }}
                  >
                    <Sliders className="mr-2 h-3.5 w-3.5" />{' '}
                    {addon.active
                      ? t('admin.ops.addons.deactivate', 'Deactivate')
                      : t('admin.ops.addons.activate', 'Activate')}
                  </DropdownMenuItem>
                </Can>
                <DropdownMenuSeparator />
                <Can code="Services.Manage">
                  <DropdownMenuItem
                    className="text-rose-400"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(addon);
                    }}
                  >
                    <X className="mr-2 h-3.5 w-3.5" />{' '}
                    {t('admin.ops.addons.deleteProduct', 'Delete Product')}
                  </DropdownMenuItem>
                </Can>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div>
          <span className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
            #{addon.id}
          </span>
          <h4 className="text-foreground group-hover:text-primary line-clamp-1 text-base font-bold transition-colors">
            {addon.name}
          </h4>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {categoryLabel(t, addon.category)} ·{' '}
            {addon.activeSubscriptions === 1
              ? t('admin.ops.addons.subscriberOne', '{n} active subscriber', {
                  n: addon.activeSubscriptions,
                })
              : t('admin.ops.addons.subscriberMany', '{n} active subscribers', {
                  n: addon.activeSubscriptions,
                })}
          </p>
        </div>
        <div className="border-border/50 flex items-center justify-between border-t pt-2">
          <div>
            <span className="text-muted-foreground text-xs uppercase">
              {t('admin.ops.addons.retailPrice', 'Retail Price')}
            </span>
            <p className="text-foreground font-mono text-lg font-bold">
              {formatBdtWithSymbol(addon.price)}
              <span className="text-muted-foreground text-xs font-normal">
                {addon.billingType === 'monthly'
                  ? t('admin.ops.addons.perMonth', '/mo')
                  : ` ${t('admin.ops.addons.once', 'once')}`}
              </span>
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary h-auto p-0 text-xs font-medium transition-transform group-hover:translate-x-1"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(addon);
            }}
          >
            {t('admin.ops.addons.inspect', 'Inspect')} <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
