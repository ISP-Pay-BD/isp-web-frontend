import { num, str } from '@/lib/api/case';
import type { PaymentEditValues } from '../schemas/payment-edit.schema';
import type { ManualInvoiceValues } from '../schemas/manual-invoice.schema';

/** Billing month names in the backend's `month` format (PHP date('F')). */
export const BILLING_MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString('en', { month: 'long' }));

/** Methods offered by the record/edit forms (stored as free-text `method`). */
export const PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card'] as const;

/** `GET /v1/payments/{id}` (Rust `PaymentDetails`) mapped for the edit page. */
export interface PaymentDetails {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  packageName: string | null;
  amountBdt: number;
  paidAmountBdt: number;
  month: string;
  status: 'successful' | 'pending' | 'failed';
  method: string;
  reference: string;
  note: string;
  /** `YYYY-MM-DDTHH:mm` for a datetime-local input, '' when unpaid. */
  paidAtLocal: string;
}

const PAID = new Set(['successful', 'success', 'completed', 'paid']);

export function toEditStatus(raw: unknown): PaymentDetails['status'] {
  const s = str(raw).toLowerCase();
  if (PAID.has(s)) return 'successful';
  return s === 'pending' ? 'pending' : 'failed';
}

/** `2026-11-30 14:05:00` / `2026-11-30T14:05:00Z` → `2026-11-30T14:05` (no timezone shift). */
export function toLocalInput(raw: unknown): string {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(str(raw));
  return m ? `${m[1]}T${m[2]}` : '';
}

/** `2026-11-30T14:05` → `2026-11-30 14:05:00` (the backend stores it verbatim). */
export function fromLocalInput(value: string): string | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(value.trim());
  return m ? `${m[1]} ${m[2]}:${m[3] ?? '00'}` : undefined;
}

/** Taka → integer cents without float drift (`12.345` → 1235). */
export function takaToCents(value: number | string): number {
  const s = String(value).trim();
  const m = /^(\d+)(?:\.(\d*))?$/.exec(s);
  if (!m) return Math.round(Number(s) * 100);
  const frac = (m[2] ?? '').padEnd(3, '0');
  return Number(m[1]) * 100 + Number(frac.slice(0, 2)) + (Number(frac[2]) >= 5 ? 1 : 0);
}

export function toPaymentDetails(raw: unknown): PaymentDetails {
  const r = (raw ?? {}) as Record<string, unknown>;
  const c = (r.customer ?? {}) as Record<string, unknown>;
  const amountCents = num(r.amount_cents);
  const payCents = r.pay_amount_cents === null || r.pay_amount_cents === undefined ? amountCents : num(r.pay_amount_cents);
  const month = str(r.month);
  return {
    id: str(r.payment_id ?? r.id),
    customerId: str(c.id),
    customerName: str(c.name),
    customerPhone: str(c.phone),
    packageName: c.package_name ? str(c.package_name) : null,
    amountBdt: amountCents / 100,
    paidAmountBdt: payCents / 100,
    month: BILLING_MONTHS.find((m) => m.toLowerCase() === month.toLowerCase()) ?? month,
    status: toEditStatus(r.status),
    method: str(r.method),
    reference: str(r.reference),
    note: str(r.note),
    paidAtLocal: toLocalInput(r.paid_at),
  };
}

/** Form → `PATCH /v1/payments/{id}` (Rust `UpdatePaymentPayload`, Rust-native field names). */
export function toPatchBody(v: PaymentEditValues): Record<string, unknown> {
  const body: Record<string, unknown> = {
    amount_cents: takaToCents(v.amountBdt),
    method: v.method,
    status: v.status,
    reference: v.reference?.trim() ?? '',
    note: v.note?.trim() ?? '',
    month: v.month,
  };
  const paidAt = v.paidAt ? fromLocalInput(v.paidAt) : undefined;
  if (paidAt) body.paid_at = paidAt;
  return body;
}

/** Form → `POST /v1/payments/manual-invoice` (Rust `SaveManualInvoiceRequest`). */
export function toManualInvoiceBody(v: ManualInvoiceValues): Record<string, unknown> {
  const body: Record<string, unknown> = {
    customer_id: Number(v.customerId),
    amount_cents: takaToCents(v.amountBdt),
    month: v.month,
  };
  if (v.note?.trim()) body.note = v.note.trim();
  return body;
}
