'use client';

import { CircleAlert, Trash } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { buttonVariants } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

/** Bulk-action bar: "Delete (n)" button with a confirm dialog for the selected rows. */
export function DataTableDeleteSelected({
  selectedCount,
  onConfirm,
}: {
  selectedCount: number;
  onConfirm: () => void;
}) {
  const t = useTranslations();

  return (
    <AlertDialog>
      <AlertDialogTrigger
        type="button"
        className={cn(buttonVariants({ variant: 'outline' }), 'border-border/80 h-9 gap-2 text-xs')}
      >
        <Trash
          className="text-destructive -ms-1 opacity-60"
          size={15}
          strokeWidth={2}
          aria-hidden
        />
        {t('common.delete', 'Delete')}
        <span className="border-border bg-background text-muted-foreground ms-1.5 -me-1 inline-flex h-5 max-h-full items-center rounded border px-1.5 font-mono text-xs font-bold">
          {selectedCount}
        </span>
      </AlertDialogTrigger>
      <AlertDialogContent size="default" className="sm:max-w-md">
        <div className="flex flex-col gap-2 max-sm:items-center sm:flex-row sm:gap-4">
          <div
            className="border-border bg-destructive/10 text-destructive flex size-9 shrink-0 items-center justify-center rounded-full border"
            aria-hidden
          >
            <CircleAlert size={16} strokeWidth={2} />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('common.table.deleteTitle', 'Are you absolutely sure?')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedCount === 1
                ? t(
                    'common.table.deleteOne',
                    'This action cannot be undone. This will permanently delete {n} selected row.',
                    { n: selectedCount },
                  )
                : t(
                    'common.table.deleteMany',
                    'This action cannot be undone. This will permanently delete {n} selected rows.',
                    { n: selectedCount },
                  )}
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel', 'Cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t('common.delete', 'Delete')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
