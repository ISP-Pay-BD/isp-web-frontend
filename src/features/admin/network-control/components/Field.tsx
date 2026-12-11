'use client';

import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useLocale } from '@/i18n/locale-context';
import { cn } from '@/lib/utils';

/** Label + control + translated validation error. */
export function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const { te } = useLocale();
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      {error ? <p className="text-destructive text-xs">{te(error)}</p> : null}
    </div>
  );
}

/** A bordered row with a label and a switch. */
export function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="space-y-0.5">
        <Label htmlFor={id}>{label}</Label>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={(x) => onChange(x === true)} />
    </div>
  );
}

/** Thin stacked progress bar: success (green), failed (red), rest (grey). */
export function ProgressBar({
  ok,
  bad,
  done,
  label,
}: {
  ok: number;
  bad: number;
  done: number;
  label: string;
}) {
  return (
    <div className="space-y-1">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done}
        className="bg-muted flex h-2 w-full overflow-hidden rounded-full"
      >
        <div className="bg-emerald-500" style={{ width: `${ok}%` }} />
        <div className="bg-red-500" style={{ width: `${bad}%` }} />
        <div className="bg-slate-400/60" style={{ width: `${Math.max(0, done - ok - bad)}%` }} />
      </div>
      <p className="text-muted-foreground font-mono text-xs tabular-nums">{done}%</p>
    </div>
  );
}
