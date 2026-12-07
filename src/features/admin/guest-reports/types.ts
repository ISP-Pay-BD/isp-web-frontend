import type { SpotStatus } from '@/features/admin/guest-wifi/types';

export { camel, taka } from '@/features/admin/guest-wifi/types';

export interface MapSpot {
  id: number;
  code: string;
  name: string;
  status: SpotStatus;
  ownerCustomerId: number | null;
  ownerName: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  sharingEnabled: boolean;
  guestsOnline: number;
  sessionsOpen: number;
  passes30d: number;
  sales30dCents: number;
  lastSeenAt: string | null;
}

export interface Heatmap {
  from: string;
  to: string;
  spotId: number | null;
  timezone: string;
  /** 7 rows (0 = Monday) × 24 hours. */
  purchases: number[][];
  sessions: number[][];
  maxPurchases: number;
  maxSessions: number;
  totalPurchases: number;
  totalSessions: number;
}

export interface GatewayFee {
  method: string;
  feePercent: number;
}

export interface PnlRow {
  spotId: number;
  spotName: string;
  spotCode: string;
  ownerName: string | null;
  status: string;
  planCount: number;
  planCents: number;
  voucherCount: number;
  voucherCents: number;
  otherCents: number;
  grossCents: number;
  gatewayFeeCents: number;
  ownerShareCents: number;
  /** Reseller commission on vouchers redeemed here; already taken out of `ispNetCents`. */
  resellerCommissionCents?: number;
  ispNetCents: number;
}

export interface PnlReport {
  from: string;
  to: string;
  rows: PnlRow[];
  totals: PnlRow;
  fees: GatewayFee[];
}

export type PnlSort = 'gross' | 'net' | 'fees' | 'owner' | 'vouchers' | 'name';
export type SortDir = 'asc' | 'desc';

export interface OwnerOption {
  id: number;
  name: string;
  username: string | null;
  spots: number;
  balanceCents: number;
}

export interface StatementMonth {
  month: string;
  earningsCents: number;
  payoutsCents: number;
  entries: number;
}

export interface StatementSpot {
  spotId: number | null;
  spotName: string;
  passes: number;
  earnedCents: number;
}

export interface StatementEntry {
  createdAt: string;
  kind: 'payout' | 'payout_back' | 'adjustment' | string;
  payoutId: number | null;
  amountCents: number;
  note: string | null;
}

export interface OwnerStatement {
  ownerCustomerId: number;
  ownerName: string;
  ownerUsername: string | null;
  tenantName: string;
  month: string;
  periodFrom: string;
  periodTo: string;
  openingCents: number;
  earningsCents: number;
  payoutsCents: number;
  adjustmentsCents: number;
  closingCents: number;
  spots: StatementSpot[];
  entries: StatementEntry[];
}

/** Marker colour per spot status (map pins and legend). */
export const STATUS_COLORS: Record<SpotStatus, string> = {
  active: '#10b981',
  pending: '#f59e0b',
  offline: '#ef4444',
  disabled: '#94a3b8',
};

export function statusColor(s: string): string {
  return STATUS_COLORS[s as SpotStatus] ?? STATUS_COLORS.disabled;
}

/** Spots that can be drawn on a map. */
export function locatedSpots(
  spots: MapSpot[],
): (MapSpot & { latitude: number; longitude: number })[] {
  return spots.filter(
    (s): s is MapSpot & { latitude: number; longitude: number } =>
      s.latitude != null &&
      s.longitude != null &&
      Number.isFinite(s.latitude) &&
      Number.isFinite(s.longitude) &&
      Math.abs(s.latitude) <= 90 &&
      Math.abs(s.longitude) <= 180 &&
      !(s.latitude === 0 && s.longitude === 0),
  );
}

/** Local `YYYY-MM-DD` of a Date. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** [from, to] covering the last `days` days ending `today`. */
export function lastDays(days: number, today: Date = new Date()): [string, string] {
  const from = new Date(today);
  from.setDate(from.getDate() - (days - 1));
  return [isoDate(from), isoDate(today)];
}

/** `count` months back from `today`, newest first, as `YYYY-MM`. */
export function recentMonths(count: number, today: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

/** Months to offer: the owner's active months plus the last 12, newest first, no duplicates. */
export function monthChoices(active: string[], today: Date = new Date()): string[] {
  return [...new Set([...recentMonths(12, today), ...active])].sort().reverse();
}

/** "2026-11" → "Nov 2026". */
export function monthLabel(month: string, locale = 'en-US'): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return new Date(y, m - 1, 1).toLocaleDateString(locale, { month: 'short', year: 'numeric' });
}

/** Mon..Sun, matching the heatmap rows (0 = Monday). */
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** 0..1 intensity of a heatmap cell. */
export function intensity(value: number, max: number): number {
  if (!max || value <= 0) return 0;
  return Math.min(1, value / max);
}

/** Cell background: transparent at 0, then a teal-to-indigo ramp. */
export function heatColor(value: number, max: number): string {
  const k = intensity(value, max);
  if (k === 0) return 'transparent';
  const alpha = 0.15 + 0.85 * k;
  return `rgba(13, 148, 136, ${alpha.toFixed(2)})`;
}

/** The busiest cell, or null when the grid is empty. */
export function peakCell(grid: number[][]): { day: number; hour: number; value: number } | null {
  let best: { day: number; hour: number; value: number } | null = null;
  grid.forEach((row, day) =>
    row.forEach((value, hour) => {
      if (value > 0 && (!best || value > best.value)) best = { day, hour, value };
    }),
  );
  return best;
}

/** "07:00–08:00". */
export function hourRange(hour: number): string {
  const p = (n: number) => String(n % 24).padStart(2, '0');
  return `${p(hour)}:00–${p(hour + 1)}:00`;
}

/** Signed paisa as "−৳30" / "+৳40". */
export function signedTaka(cents: number, fmt: (c: number) => string): string {
  if (cents < 0) return `−${fmt(Math.abs(cents))}`;
  if (cents > 0) return `+${fmt(cents)}`;
  return fmt(0);
}

/** Request body for PUT /guest-reports/gateway-fees. */
export function feesBody(fees: { method: string; feePercent: string | number }[]) {
  return {
    fees: fees
      .map((f) => ({ method: f.method.trim().toLowerCase(), fee_percent: Number(f.feePercent) }))
      .filter((f) => f.method !== ''),
  };
}

/** Client-side check before saving fees; returns an error key or null. */
export function feesError(fees: { method: string; feePercent: string | number }[]): string | null {
  const seen = new Set<string>();
  for (const f of fees) {
    const m = f.method.trim().toLowerCase();
    if (!m) continue;
    if (!/^[a-z0-9_]{1,16}$/.test(m)) return 'method';
    const p = Number(f.feePercent);
    if (String(f.feePercent).trim() === '' || !Number.isFinite(p) || p < 0 || p > 100)
      return 'percent';
    if (seen.has(m)) return 'duplicate';
    seen.add(m);
  }
  return null;
}
