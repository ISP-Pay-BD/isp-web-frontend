'use client';

import { Edit, Gauge } from 'lucide-react';
import type { IspPackage } from '../types';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Can } from '@/components/shared/Can';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { priceOf, type CycleLabelMap, type StatusLabelFn } from './package-helpers';

interface PackageInspectorSheetProps {
  selectedPkg: IspPackage | null;
  onSelectedPkgChange: (pkg: IspPackage | null) => void;
  cycleLabel: CycleLabelMap;
  statusLabel: StatusLabelFn;
  onEdit: (pkg: IspPackage) => void;
}

/** Side sheet showing one package's details. */
export function PackageInspectorSheet({
  selectedPkg,
  onSelectedPkgChange,
  cycleLabel,
  statusLabel,
  onEdit,
}: PackageInspectorSheetProps) {
  const { t } = useLocale();
  return (
    <Sheet open={Boolean(selectedPkg)} onOpenChange={(open) => !open && onSelectedPkgChange(null)}>
      <SheetContent className="border-border/80 w-full space-y-6 overflow-y-auto border-l p-6 sm:max-w-md">
        {selectedPkg && (
          <>
            <SheetHeader className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold tracking-wider capitalize"
                >
                  {cycleLabel[selectedPkg.pricingType]}
                </Badge>
                <Badge variant="outline" className="text-xs capitalize">
                  {statusLabel(selectedPkg.status)}
                </Badge>
              </div>
              <SheetTitle className="text-foreground text-xl font-bold">
                {selectedPkg.name}
              </SheetTitle>
              <SheetDescription className="text-muted-foreground font-mono text-xs">
                {t('admin.packages.page.idLabel', 'ID: {id}', { id: selectedPkg.id })}
              </SheetDescription>
            </SheetHeader>

            <div className="bg-muted/20 border-border/50 grid grid-cols-2 gap-3 rounded-xl border p-4">
              <div>
                <div className="text-muted-foreground flex items-center gap-1 text-xs font-semibold">
                  <Gauge className="h-3 w-3" /> {t('admin.packages.page.bandwidth', 'Bandwidth')}
                </div>
                <div className="text-foreground mt-0.5 font-mono text-2xl font-black">
                  {selectedPkg.bandwidth || '—'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-muted-foreground text-xs font-semibold">
                  {t('admin.packages.page.price', 'Price')}
                </div>
                <div className="text-primary mt-0.5 font-mono text-2xl font-black">
                  <CurrencyDisplay amount={priceOf(selectedPkg)} />
                </div>
                {selectedPkg.sellingPrice !== null && (
                  <div className="text-muted-foreground mt-1 text-xs">
                    {t('admin.packages.page.base', 'base')}{' '}
                    <CurrencyDisplay amount={selectedPkg.price} />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-card border-border/50 flex items-center justify-between rounded-lg border p-2.5 font-mono">
                <span className="text-muted-foreground">
                  {t('admin.packages.page.mikrotikProfile', 'MikroTik Profile')}
                </span>
                <span className="text-foreground font-bold">
                  {selectedPkg.mikrotikProfile ?? '—'}
                </span>
              </div>
              <div className="bg-card border-border/50 flex items-center justify-between rounded-lg border p-2.5 font-mono">
                <span className="text-muted-foreground">
                  {t('admin.packages.page.previewDays', 'Preview days')}
                </span>
                <span className="text-foreground font-bold">{selectedPkg.preview ?? '—'}</span>
              </div>
              <div className="bg-card border-border/50 flex items-center justify-between rounded-lg border p-2.5">
                <span className="text-muted-foreground">
                  {t('admin.packages.page.subscribers', 'Subscribers')}
                </span>
                <span className="text-foreground font-mono font-bold">
                  {formatCount(selectedPkg.subscriberCount)}
                </span>
              </div>
            </div>

            <div className="border-border/60 flex items-center gap-2 border-t pt-4">
              <Can menu="packages" action="update">
                <Button
                  onClick={() => {
                    const p = selectedPkg;
                    onSelectedPkgChange(null);
                    onEdit(p);
                  }}
                  className="bg-primary text-primary-foreground h-9 flex-1 text-xs font-semibold"
                >
                  <Edit className="mr-1.5 h-3.5 w-3.5" />{' '}
                  {t('admin.packages.page.editPackage', 'Edit Package')}
                </Button>
              </Can>
              <Button
                variant="outline"
                onClick={() => onSelectedPkgChange(null)}
                className="h-9 text-xs"
              >
                {t('common.close', 'Close')}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
