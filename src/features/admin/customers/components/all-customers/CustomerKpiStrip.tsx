'use client';

import type { CustomerSummary } from '../../types';
import { useTranslations } from '@/i18n/locale-context';

interface CustomerKpiStripProps {
  summary: CustomerSummary | undefined;
  selectedCount: number;
  onClearSelection: () => void;
}

/** KPI metric strip (backend summary) with the current selection chip. */
export function CustomerKpiStrip({ summary, selectedCount, onClearSelection }: CustomerKpiStripProps) {
  const t = useTranslations();
  const count = (n: number | undefined) => (summary ? n ?? 0 : '…');
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/80 backdrop-blur-sm px-4 py-3 text-xs shadow-2xs">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
        <span>
          {t('admin.customers.list.kpiTotal', 'Total')} <span className="font-bold text-foreground tabular-nums">{count(summary?.total)}</span> {t('admin.customers.list.kpiSubscribers', 'subscribers')}
        </span>
        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden />
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{count(summary?.online)}</span> {t('admin.customers.list.kpiOnline', 'online')}
        </span>
        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden />
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
          <span className="font-bold text-muted-foreground tabular-nums">{count(summary?.offline)}</span> {t('admin.customers.list.kpiOffline', 'offline')}
        </span>
        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden />
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          <span className="font-bold text-rose-500 tabular-nums">{count(summary?.expired)}</span> {t('admin.customers.list.kpiExpired', 'expired')}
        </span>
        <span className="hidden h-3 w-px bg-border sm:block" aria-hidden />
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          <span className="font-bold text-amber-500 tabular-nums">{count(summary?.due7)}</span> {t('admin.customers.list.kpiDue7', 'due in 7 days')}
        </span>
      </div>

      {selectedCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <span>{t('admin.customers.list.selected', '{n} customer(s) selected', { n: selectedCount })}</span>
          <button
            type="button"
            onClick={() => onClearSelection()}
            className="ml-1 cursor-pointer text-xs text-muted-foreground underline hover:text-foreground"
          >
            {t('admin.customers.list.clear', 'Clear')}
          </button>
        </div>
      )}
    </div>
  );
}
