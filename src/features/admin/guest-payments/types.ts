/** Guest Wi-Fi money: price rules, subscriptions, resellers, auto payouts (camelCased API shapes). */

export type RuleMode = 'multiplier' | 'fixed';

export interface PriceRule {
  id: number;
  planId: number | null;
  name: string;
  /** bit 0 = Sunday … bit 6 = Saturday. */
  weekdays: number;
  startTime: string;
  endTime: string;
  mode: RuleMode;
  multiplier: number | null;
  fixedPriceCents: number | null;
  priority: number;
  active: boolean;
}

export interface PlanPriceNow {
  planId: number;
  basePriceCents: number;
  priceCents: number;
  ruleId: number | null;
  ruleName: string | null;
}

export interface SubscriptionPlan {
  id: number;
  name: string;
  days: number;
  priceCents: number;
  downKbps: number | null;
  upKbps: number | null;
  active: boolean;
  sortOrder: number;
}

export type SubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled';

export interface GuestSubscription {
  id: number;
  guestId: number;
  phone: string | null;
  planId: number;
  planName: string | null;
  spotName: string | null;
  amountCents: number;
  days: number;
  status: SubscriptionStatus;
  gateway: string | null;
  gatewayTrx: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface Reseller {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  commissionPercent: number;
  active: boolean;
  notes: string | null;
  balanceCents: number;
  earnedCents: number;
  vouchersAssigned: number;
  vouchersSold: number;
  createdAt: string;
}

export interface VoucherBatchStats {
  batchId: string;
  planName: string | null;
  total: number;
  unused: number;
  sold: number;
  voided: number;
  soldCents: number;
  commissionCents: number;
  resellerId: number | null;
  resellerName: string | null;
  commissionPercent: number | null;
  createdAt: string;
}

export interface ResellerLedgerRow {
  id: number;
  purchaseId: number | null;
  payoutId: number | null;
  kind: 'commission' | 'payout' | 'payout_back' | 'adjustment';
  amountCents: number;
  note: string | null;
  createdAt: string;
}

export type ResellerPayoutMethod = 'cash' | 'bkash' | 'bank' | 'other';

export interface ResellerPayout {
  id: number;
  resellerId: number;
  resellerName: string | null;
  amountCents: number;
  method: ResellerPayoutMethod;
  status: 'pending' | 'paid' | 'cancelled';
  reference: string | null;
  note: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface PayoutSettings {
  autoPayout: boolean;
  maxAutoCents: number | null;
  maxAttempts: number;
  retryMinutes: number;
  configured: boolean;
  mock: boolean;
}

/** `unknown` = the last try may have reached bKash: check the panel, never re-send by one click. */
export type TransferStatus = 'queued' | 'sending' | 'sent' | 'failed' | 'manual' | 'unknown';

export interface PayoutTransfer {
  id: number;
  payoutId: number;
  ownerCustomerId: number;
  ownerName: string | null;
  amountCents: number;
  account: string | null;
  status: TransferStatus;
  payoutStatus: 'requested' | 'paid' | 'rejected';
  attempts: number;
  nextAttemptAt: string | null;
  reference: string | null;
  lastError: string | null;
  mock: boolean;
  updatedAt: string;
}
