'use client';

import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { useDayLabel } from './DayPicker';
import { DAYS, mbps, weekGrid, type Day, type SpeedWindow } from '../types';

const PALETTE = [
  'bg-sky-500/70',
  'bg-emerald-500/70',
  'bg-amber-500/70',
  'bg-violet-500/70',
  'bg-rose-500/70',
  'bg-teal-500/70',
];

/**
 * Weekly 7×24 grid of guest speed windows. Spot windows paint over tenant
 * defaults. Clicking an hour calls `onPick` (e.g. to add a window there);
 * clicking a painted hour calls `onEdit` with its window.
 */
export function WeekGrid({
  windows,
  onPick,
  onEdit,
}: {
  windows: SpeedWindow[];
  onPick?: (day: Day, hour: number) => void;
  onEdit?: (w: SpeedWindow) => void;
}) {
  const t = useTranslations();
  const dayLabel = useDayLabel();
  const grid = weekGrid(windows);
  const colour = new Map(windows.map((w, i) => [w.id, PALETTE[i % PALETTE.length]]));
  const used = windows.filter((w) => grid.some((row) => row.some((c) => c?.id === w.id)));

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0.5 text-[10px]">
          <thead>
            <tr>
              <th className="w-10" />
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} className="text-muted-foreground font-mono font-normal">
                  {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d, di) => (
              <tr key={d}>
                <th scope="row" className="text-muted-foreground pr-1 text-left font-medium">
                  {dayLabel(d)}
                </th>
                {grid[di].map((w, h) => (
                  <td key={h} className="p-0">
                    <button
                      type="button"
                      title={
                        w
                          ? `${w.label ?? ''} ${w.from}–${w.to} ↓${mbps(w.downKbps)} ↑${mbps(w.upKbps)}`.trim()
                          : t('admin.networkControl.speed.gridDefault', 'Spot default speed')
                      }
                      aria-label={`${dayLabel(d)} ${String(h).padStart(2, '0')}:00`}
                      onClick={() => (w ? onEdit?.(w) : onPick?.(d, h))}
                      disabled={!onPick && !onEdit}
                      className={cn(
                        'block h-6 w-full rounded-sm transition-opacity hover:opacity-80 disabled:cursor-default',
                        w ? colour.get(w.id) : 'bg-muted',
                        w && w.spotId === null && 'opacity-60',
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {used.length > 0 ? (
        <ul className="flex flex-wrap gap-3 text-xs">
          {used.map((w) => (
            <li key={w.id} className="flex items-center gap-1.5">
              <span className={cn('h-3 w-3 rounded-sm', colour.get(w.id))} />
              <span className="text-foreground font-medium">{w.label || `${w.from}–${w.to}`}</span>
              <span className="text-muted-foreground font-mono">
                ↓{mbps(w.downKbps)} ↑{mbps(w.upKbps)}
              </span>
              {w.spotId === null ? (
                <span className="text-muted-foreground">
                  ({t('admin.networkControl.speed.allSpots', 'all spots')})
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
