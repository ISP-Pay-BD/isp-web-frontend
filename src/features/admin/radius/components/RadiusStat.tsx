import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** KPI tile used across the RADIUS pages. */
export function RadiusStat({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'text-primary',
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <div className="border-border/60 bg-card/60 hover:border-primary/30 flex flex-col justify-between rounded-xl border p-4 shadow-sm backdrop-blur-sm transition-colors duration-200 ease-out">
      <div className="text-muted-foreground flex items-center justify-between text-xs font-medium">
        <span>{label}</span>
        <Icon className={cn('h-4 w-4', tone)} />
      </div>
      <div className="mt-2">
        <div className="text-foreground text-2xl font-bold tabular-nums">{value}</div>
        {hint ? <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p> : null}
      </div>
    </div>
  );
}
