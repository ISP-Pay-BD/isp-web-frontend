'use client';

import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { DAYS, type Day } from '../types';

/** Short day name, translated. */
export function useDayLabel() {
  const t = useTranslations();
  const labels: Record<Day, string> = {
    mon: t('admin.networkControl.days.mon', 'Mon'),
    tue: t('admin.networkControl.days.tue', 'Tue'),
    wed: t('admin.networkControl.days.wed', 'Wed'),
    thu: t('admin.networkControl.days.thu', 'Thu'),
    fri: t('admin.networkControl.days.fri', 'Fri'),
    sat: t('admin.networkControl.days.sat', 'Sat'),
    sun: t('admin.networkControl.days.sun', 'Sun'),
  };
  return (d: Day) => labels[d];
}

/** Toggle buttons for the days of a weekly window. */
export function DayPicker({
  value,
  onChange,
  id,
}: {
  value: Day[];
  onChange: (days: Day[]) => void;
  id?: string;
}) {
  const label = useDayLabel();
  return (
    <div id={id} role="group" className="flex flex-wrap gap-1">
      {DAYS.map((d) => {
        const on = value.includes(d);
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(
                on
                  ? value.filter((x) => x !== d)
                  : DAYS.filter((x) => x === d || value.includes(x)),
              )
            }
            className={cn(
              'h-8 min-w-11 rounded-md border px-2 text-xs font-medium transition-colors',
              on
                ? 'border-primary bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {label(d)}
          </button>
        );
      })}
    </div>
  );
}
