'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useLocale } from '@/i18n/locale-context';
import { UsagePanel } from './UsagePanel';

interface Props {
  /** Guest pass to show; `null` closes the drawer. */
  purchaseId: number | null;
  title?: string;
  onClose: () => void;
}

/** Side drawer with the live usage graph of one guest pass (used from the guest sales list). */
export function GuestUsageDrawer({ purchaseId, title, onClose }: Props) {
  const { t } = useLocale();
  return (
    <Sheet open={purchaseId != null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="bg-card border-border text-foreground w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title ?? t('admin.networkWatch.drawer.title', 'Guest usage')}</SheetTitle>
          <SheetDescription>
            {t('admin.networkWatch.drawer.desc', 'Download and upload of this guest pass over time.')}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {purchaseId != null ? <UsagePanel target={{ purchaseId }} /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
