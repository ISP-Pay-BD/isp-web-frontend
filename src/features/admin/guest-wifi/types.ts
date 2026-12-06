import { camelizeKeys } from '@/lib/api/case';

export const camel = <T>(raw: unknown): T => camelizeKeys<T>(raw);

export interface GuestSettings {
  enabled: boolean;
  ownerSharePercent: number;
  trialMinutes: number;
  minPayoutCents: number;
  publicSsid: string;
  portalTitle: string | null;
}

export interface GuestDashboard {
  spots: number;
  spotsOnline: number;
  guestsOnline: number;
  passesActive: number;
  trialsToday: number;
  salesTodayCents: number;
  sales30dCents: number;
  ownerShare30dCents: number;
  payoutsPending: number;
  payoutsPendingCents: number;
  vouchersUnused: number;
}

export type SpotStatus = 'pending' | 'active' | 'offline' | 'disabled';

export interface GuestSpot {
  id: number;
  code: string;
  ownerCustomerId: number | null;
  ownerName: string | null;
  name: string;
  deviceKind: 'openwrt' | 'mikrotik';
  nasId: number | null;
  status: SpotStatus;
  sharingEnabled: boolean;
  scheduleEnabled: boolean;
  scheduleFrom: string | null;
  scheduleTo: string | null;
  maxGuests: number;
  guestDownKbps: number;
  guestUpKbps: number;
  ownerSharePercent: number | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  lastSeenAt: string | null;
  agentVersion: string | null;
  wanIp: string | null;
  guestsOnline: number;
  revenue30dCents: number;
  createdAt: string;
}

export interface GuestPlan {
  id: number;
  name: string;
  durationMinutes: number;
  dataLimitMb: number | null;
  priceCents: number;
  downKbps: number | null;
  upKbps: number | null;
  active: boolean;
  sortOrder: number;
}

export interface GuestPurchase {
  id: number;
  guestId: number | null;
  phone: string | null;
  spotId: number | null;
  spotName: string | null;
  planId: number | null;
  planName: string | null;
  kind: 'plan' | 'trial' | 'voucher';
  amountCents: number;
  status: 'pending' | 'unused' | 'active' | 'expired' | 'cancelled' | 'void';
  gateway: string | null;
  gatewayTrx: string | null;
  voucherCode: string | null;
  batchId: string | null;
  radiusUsername: string | null;
  durationMinutes: number;
  dataLimitMb: number | null;
  activatedAt: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface GuestPayout {
  id: number;
  ownerCustomerId: number;
  ownerName: string | null;
  amountCents: number;
  method: 'bill_credit' | 'bkash';
  account: string | null;
  status: 'requested' | 'paid' | 'rejected';
  reference: string | null;
  decidedAt: string | null;
  createdAt: string;
}

/** Paisa → "৳1,234.5" style text, independent of the UI locale. */
export function taka(cents: number): string {
  const v = (cents ?? 0) / 100;
  return `৳${v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/** 90 → "1 h 30 min", 1440 → "1 day", 45 → "45 min". */
export function duration(minutes: number): string {
  if (!minutes || minutes <= 0) return '—';
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d} day${d > 1 ? 's' : ''}`);
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  return parts.join(' ');
}

/** 5120 kbps → "5 Mbps", 512 → "512 kbps". */
export function speed(kbps: number | null | undefined): string {
  if (!kbps) return '—';
  return kbps >= 1024 && kbps % 1024 === 0 ? `${kbps / 1024} Mbps` : `${kbps} kbps`;
}

/** MB → "500 MB" / "2 GB"; none → null (the caller says "Unlimited"). */
export function dataCap(mb: number | null | undefined): string | null {
  if (!mb) return null;
  return mb >= 1024 && mb % 1024 === 0 ? `${mb / 1024} GB` : `${mb} MB`;
}

export function spotTone(s: SpotStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (s === 'active') return 'success';
  if (s === 'offline') return 'danger';
  if (s === 'pending') return 'warning';
  return 'neutral';
}

export function hhmm(v: string | null | undefined): string {
  return v ? v.slice(0, 5) : '';
}

export function purchaseTone(
  s: GuestPurchase['status'] | GuestPayout['status'],
): 'success' | 'warning' | 'danger' | 'neutral' | 'info' {
  if (s === 'active' || s === 'paid') return 'success';
  if (s === 'pending' || s === 'requested') return 'warning';
  if (s === 'unused') return 'info';
  if (s === 'void' || s === 'rejected' || s === 'cancelled') return 'danger';
  return 'neutral';
}
