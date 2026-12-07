/**
 * Pure helpers for the guest Wi-Fi money pages: weekday masks, rule
 * previews, form → API bodies and the client-side checks that mirror the
 * backend validators. Error strings are English; pages show them via `te()`.
 */
import { fromCents, toCents } from '@/features/admin/guest-wifi/schemas/guest.schema';
import type {
  PayoutSettings,
  PriceRule,
  Reseller,
  ResellerPayoutMethod,
  RuleMode,
  SubscriptionPlan,
} from './types';

export { fromCents, toCents };

// ── weekdays ───────────────────────────────────────────────────────────

/** 0 = Sunday … 6 = Saturday, matching the backend bit order. */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export const ALL_DAYS_MASK = 0b111_1111;

export function maskFromDays(days: readonly number[]): number {
  return days.reduce((m, d) => (d >= 0 && d <= 6 ? m | (1 << d) : m), 0);
}

export function daysFromMask(mask: number): number[] {
  return WEEKDAYS.filter((d) => (mask & (1 << d)) !== 0);
}

/** "18:00:00" → "18:00". */
export function hhmm(t: string | null | undefined): string {
  return (t ?? '').slice(0, 5);
}

/** Start equal to end means the rule runs all day. */
export function isAllDay(rule: Pick<PriceRule, 'startTime' | 'endTime'>): boolean {
  return hhmm(rule.startTime) === hhmm(rule.endTime);
}

/** Mirrors the backend `apply_rule`: price in paisa under one rule. */
export function priceUnderRule(
  baseCents: number,
  rule: Pick<PriceRule, 'mode' | 'multiplier' | 'fixedPriceCents'>,
): number {
  if (rule.mode === 'fixed') return Math.max(0, rule.fixedPriceCents ?? baseCents);
  const m = rule.multiplier;
  if (m == null || !Number.isFinite(m) || m < 0) return baseCents;
  return Math.max(0, Math.round(baseCents * m));
}

/** "×1.5" or "৳20" for a table cell. */
export function ruleValueLabel(
  rule: Pick<PriceRule, 'mode' | 'multiplier' | 'fixedPriceCents'>,
): string {
  if (rule.mode === 'fixed') return `৳${fromCents(rule.fixedPriceCents ?? 0)}`;
  return `×${rule.multiplier ?? 1}`;
}

// ── forms ──────────────────────────────────────────────────────────────

type Errors = Record<string, string>;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONEY = /^\d+(\.\d{1,2})?$/;
const WHOLE = /^\d+$/;
const BD_PHONE = /^01[3-9]\d{8}$/;

const optInt = (v: string) => (v.trim() === '' ? null : Number(v.trim()));
const optText = (v: string) => v.trim() || null;

function speedError(v: string): string | null {
  const s = v.trim();
  if (s === '') return null;
  return WHOLE.test(s) && Number(s) >= 64 && Number(s) <= 1_000_000
    ? null
    : 'Enter a speed of 64 kbps or more';
}

export interface RuleForm {
  planId: string;
  name: string;
  days: number[];
  startTime: string;
  endTime: string;
  mode: RuleMode;
  multiplier: string;
  fixedPrice: string;
  priority: string;
  active: boolean;
}

export function ruleToForm(r: PriceRule | null): RuleForm {
  return {
    planId: r?.planId ? String(r.planId) : '',
    name: r?.name ?? '',
    days: r ? daysFromMask(r.weekdays) : [...WEEKDAYS],
    startTime: r ? hhmm(r.startTime) : '18:00',
    endTime: r ? hhmm(r.endTime) : '22:00',
    mode: r?.mode ?? 'multiplier',
    multiplier: r?.multiplier != null ? String(r.multiplier) : '1.5',
    fixedPrice: r?.fixedPriceCents != null ? fromCents(r.fixedPriceCents) : '',
    priority: r ? String(r.priority) : '0',
    active: r?.active ?? true,
  };
}

export function validateRule(f: RuleForm): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = 'Enter a name';
  if (!TIME.test(f.startTime.trim())) e.startTime = 'Enter a time like 18:00';
  if (!TIME.test(f.endTime.trim())) e.endTime = 'Enter a time like 18:00';
  if (maskFromDays(f.days) === 0) e.days = 'Pick at least one weekday';
  if (f.mode === 'multiplier') {
    const m = Number(f.multiplier.trim());
    if (f.multiplier.trim() === '' || !Number.isFinite(m) || m < 0 || m > 10)
      e.multiplier = 'Enter a multiplier between 0 and 10';
  } else if (!MONEY.test(f.fixedPrice.trim())) {
    e.fixedPrice = 'Enter an amount like 20 or 19.50';
  }
  if (!/^-?\d+$/.test(f.priority.trim()) || Math.abs(Number(f.priority)) > 1000)
    e.priority = 'Enter a priority between -1000 and 1000';
  return e;
}

export function ruleBody(f: RuleForm) {
  return {
    plan_id: optInt(f.planId),
    name: f.name.trim(),
    weekdays: maskFromDays(f.days),
    start_time: f.startTime.trim(),
    end_time: f.endTime.trim(),
    mode: f.mode,
    multiplier: f.mode === 'multiplier' ? Number(f.multiplier.trim()) : null,
    fixed_price_cents: f.mode === 'fixed' ? toCents(f.fixedPrice) : null,
    priority: Number(f.priority.trim() || 0),
    active: f.active,
  };
}

export interface SubscriptionPlanForm {
  name: string;
  days: string;
  price: string;
  downKbps: string;
  upKbps: string;
  active: boolean;
  sortOrder: string;
}

export function subscriptionPlanToForm(p: SubscriptionPlan | null): SubscriptionPlanForm {
  return {
    name: p?.name ?? '',
    days: String(p?.days ?? 30),
    price: p ? fromCents(p.priceCents) : '300',
    downKbps: p?.downKbps ? String(p.downKbps) : '',
    upKbps: p?.upKbps ? String(p.upKbps) : '',
    active: p?.active ?? true,
    sortOrder: p ? String(p.sortOrder) : '',
  };
}

export function validateSubscriptionPlan(f: SubscriptionPlanForm): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = 'Enter a name';
  if (!WHOLE.test(f.days.trim()) || Number(f.days) < 1 || Number(f.days) > 366)
    e.days = 'Enter 1 to 366 days';
  if (!MONEY.test(f.price.trim())) e.price = 'Enter an amount like 20 or 19.50';
  const down = speedError(f.downKbps);
  if (down) e.downKbps = down;
  const up = speedError(f.upKbps);
  if (up) e.upKbps = up;
  return e;
}

export function subscriptionPlanBody(f: SubscriptionPlanForm) {
  return {
    name: f.name.trim(),
    days: Number(f.days.trim()),
    price_cents: toCents(f.price),
    down_kbps: optInt(f.downKbps),
    up_kbps: optInt(f.upKbps),
    active: f.active,
    sort_order: optInt(f.sortOrder) ?? 0,
  };
}

export interface ResellerForm {
  name: string;
  phone: string;
  address: string;
  commissionPercent: string;
  active: boolean;
  notes: string;
}

export function resellerToForm(r: Reseller | null): ResellerForm {
  return {
    name: r?.name ?? '',
    phone: r?.phone ?? '',
    address: r?.address ?? '',
    commissionPercent: String(r?.commissionPercent ?? 10),
    active: r?.active ?? true,
    notes: r?.notes ?? '',
  };
}

function percentOk(v: string): boolean {
  const s = v.trim();
  return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) <= 100;
}

export function validateReseller(f: ResellerForm): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = 'Enter a name';
  if (f.phone.trim() && !BD_PHONE.test(f.phone.replace(/\D/g, '').replace(/^880/, '0')))
    e.phone = 'Enter a valid mobile number like 01712345678';
  if (!percentOk(f.commissionPercent)) e.commissionPercent = 'Enter a commission between 0 and 100';
  return e;
}

export function resellerBody(f: ResellerForm) {
  return {
    name: f.name.trim(),
    phone: optText(f.phone),
    address: optText(f.address),
    commission_percent: Number(f.commissionPercent.trim()),
    active: f.active,
    notes: optText(f.notes),
  };
}

/** Batch assignment: empty percent = the reseller's own. */
export function assignBody(resellerId: string, percent: string) {
  return {
    reseller_id: optInt(resellerId),
    commission_percent: percent.trim() === '' ? null : Number(percent.trim()),
  };
}

export function validateAssign(resellerId: string, percent: string): Errors {
  const e: Errors = {};
  if (resellerId && percent.trim() !== '' && !percentOk(percent))
    e.percent = 'Enter a commission between 0 and 100';
  return e;
}

/** Commission on a sale, rounded down to the paisa (backend rule). */
export function commissionCents(amountCents: number, percent: number): number {
  if (amountCents <= 0 || percent < 0 || percent > 100) return 0;
  return Math.floor((amountCents * percent) / 100);
}

export interface ResellerPayoutForm {
  amount: string;
  method: ResellerPayoutMethod;
  note: string;
}

export function validateResellerPayout(f: ResellerPayoutForm, balanceCents: number): Errors {
  const e: Errors = {};
  if (!MONEY.test(f.amount.trim()) || toCents(f.amount) <= 0)
    e.amount = 'Enter an amount like 20 or 19.50';
  else if (toCents(f.amount) > balanceCents) e.amount = 'The amount is more than the balance';
  return e;
}

export function resellerPayoutBody(f: ResellerPayoutForm) {
  return { amount_cents: toCents(f.amount), method: f.method, note: optText(f.note) };
}

export interface PayoutSettingsForm {
  autoPayout: boolean;
  maxAuto: string;
  maxAttempts: string;
  retryMinutes: string;
}

export function payoutSettingsToForm(s: PayoutSettings | undefined): PayoutSettingsForm {
  return {
    autoPayout: s?.autoPayout ?? false,
    maxAuto: s?.maxAutoCents != null ? fromCents(s.maxAutoCents) : '',
    maxAttempts: String(s?.maxAttempts ?? 3),
    retryMinutes: String(s?.retryMinutes ?? 30),
  };
}

export function validatePayoutSettings(f: PayoutSettingsForm): Errors {
  const e: Errors = {};
  if (f.maxAuto.trim() && (!MONEY.test(f.maxAuto.trim()) || toCents(f.maxAuto) <= 0))
    e.maxAuto = 'Enter an amount like 20 or 19.50';
  if (!WHOLE.test(f.maxAttempts.trim()) || Number(f.maxAttempts) < 1 || Number(f.maxAttempts) > 10)
    e.maxAttempts = 'Enter 1 to 10 attempts';
  if (
    !WHOLE.test(f.retryMinutes.trim()) ||
    Number(f.retryMinutes) < 1 ||
    Number(f.retryMinutes) > 1440
  )
    e.retryMinutes = 'Enter 1 to 1440 minutes';
  return e;
}

export function payoutSettingsBody(f: PayoutSettingsForm) {
  return {
    auto_payout: f.autoPayout,
    max_auto_cents: f.maxAuto.trim() ? toCents(f.maxAuto) : null,
    max_attempts: Number(f.maxAttempts.trim()),
    retry_minutes: Number(f.retryMinutes.trim()),
  };
}

// ── display ────────────────────────────────────────────────────────────

/** "2026-12-07T10:30:00" → "2026-12-07 10:30" (UTC as the server sends it). */
export function when(v: string | null | undefined): string {
  return v ? v.replace('T', ' ').slice(0, 16) : '—';
}

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function moneyStatusTone(s: string): Tone {
  if (s === 'active' || s === 'paid' || s === 'sent') return 'success';
  if (s === 'pending' || s === 'queued' || s === 'requested') return 'warning';
  if (s === 'failed') return 'info';
  if (s === 'manual' || s === 'unknown' || s === 'cancelled' || s === 'rejected') return 'danger';
  return 'neutral';
}
