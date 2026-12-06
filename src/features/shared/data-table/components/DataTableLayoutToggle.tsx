'use client';

import { AlignCenter, AlignJustify } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import type { TableLayoutMode } from '../lib/types';

/** Full-width / centered layout switcher. */
export function DataTableLayoutToggle({
  layoutMode,
  onChange,
}: {
  layoutMode: TableLayoutMode;
  onChange: (mode: TableLayoutMode) => void;
}) {
  const t = useTranslations();

  return (
    <div className="border-border/70 bg-muted/40 flex items-center rounded-lg border p-0.5 shadow-2xs">
      <button
        type="button"
        onClick={() => onChange('full')}
        className={cn(
          'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition duration-150',
          layoutMode === 'full'
            ? 'bg-background text-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
        title={t('common.table.layoutFullTitle', 'Full width fluid data layout')}
      >
        <AlignJustify size={13} />
        <span className="hidden sm:inline">{t('common.table.layoutFull', 'Full')}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('centered')}
        className={cn(
          'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition duration-150',
          layoutMode === 'centered'
            ? 'bg-background text-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
        title={t('common.table.layoutCenterTitle', 'Centered structured container layout')}
      >
        <AlignCenter size={13} />
        <span className="hidden sm:inline">{t('common.table.layoutCenter', 'Center')}</span>
      </button>
    </div>
  );
}
