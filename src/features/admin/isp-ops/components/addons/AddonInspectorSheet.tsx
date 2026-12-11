'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { useTranslations } from '@/i18n/locale-context';
import { formatBdtWithSymbol } from '@/lib/format';
import type { Addon } from '../../catalog.types';
import { billingLabel, categoryLabel } from './addon-helpers';
import { Can } from '@/components/shared/Can';

interface AddonInspectorSheetProps {
  selectedAddon: Addon | null;
  onClose: () => void;
  togglePending: boolean;
  onToggleStatus: (a: Addon) => void;
  onEdit: (a: Addon) => void;
}

export function AddonInspectorSheet({
  selectedAddon,
  onClose,
  togglePending,
  onToggleStatus,
  onEdit,
}: AddonInspectorSheetProps) {
  const t = useTranslations();
  return (
    <Sheet open={!!selectedAddon} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="bg-card border-border text-foreground w-full overflow-y-auto sm:max-w-md">
        {selectedAddon && (
          <div className="space-y-6">
            <SheetHeader>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-primary/10 text-primary border-primary/20 font-mono text-xs"
                >
                  #{selectedAddon.id}
                </Badge>
                <Badge
                  variant="outline"
                  tone={selectedAddon.active ? 'success' : 'neutral'}
                  className="text-xs"
                >
                  {selectedAddon.active
                    ? t('status.active', 'Active')
                    : t('status.disabled', 'Disabled')}
                </Badge>
              </div>
              <SheetTitle className="text-foreground text-xl font-bold">
                {selectedAddon.name}
              </SheetTitle>
              <SheetDescription className="text-muted-foreground text-xs">
                {selectedAddon.description || t('admin.ops.addons.noDescription', 'No description')}
              </SheetDescription>
            </SheetHeader>
            <Card className="border-border/70 bg-muted/20 border p-4">
              <div className="space-y-3">
                {[
                  [
                    t('admin.ops.addons.rowCategory', 'Category'),
                    categoryLabel(t, selectedAddon.category),
                  ],
                  [
                    t('admin.ops.addons.colPrice', 'Price'),
                    `${formatBdtWithSymbol(selectedAddon.price)}`,
                  ],
                  [
                    t('admin.ops.addons.rowBilling', 'Billing'),
                    billingLabel(t, selectedAddon.billingType),
                  ],
                  [
                    t('admin.ops.addons.rowActiveSubs', 'Active Subscriptions'),
                    String(selectedAddon.activeSubscriptions),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="text-foreground font-mono font-semibold">{value}</span>
                  </div>
                ))}
              </div>
            </Card>
            <div className="flex gap-2 pt-4">
              <Can code="Services.Manage">
                <Button
                  className="flex-1 text-xs font-semibold"
                  disabled={togglePending}
                  onClick={() => onToggleStatus(selectedAddon)}
                >
                  {selectedAddon.active
                    ? t('admin.ops.addons.deactivateProduct', 'Deactivate Product')
                    : t('admin.ops.addons.activateProduct', 'Activate Product')}
                </Button>
              </Can>
              <Can code="Services.Manage">
                <Button
                  variant="outline"
                  className="text-xs"
                  onClick={() => {
                    onEdit(selectedAddon);
                    onClose();
                  }}
                >
                  {t('common.edit', 'Edit')}
                </Button>
              </Can>
              <Button variant="outline" className="text-xs" onClick={onClose}>
                {t('common.close', 'Close')}
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
