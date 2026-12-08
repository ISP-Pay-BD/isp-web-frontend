/** The Second Admins "Expire Date" and "Payment" columns, with PHP `Admin::fetch` rules. */

export type PaymentState = 'paid' | 'trial' | 'trial_expired' | 'expired' | 'none';

interface SubscriptionFields {
  subscriptionStatus: string | null;
  willExpire: string | null;
  trialEndsAt: string | null;
}

const DAY = 86_400_000;

function parse(value: string | null): number | null {
  if (!value) return null;
  const time = new Date(value.replace(' ', 'T')).getTime();
  return Number.isNaN(time) ? null : time;
}

const daysBetween = (from: number, to: number) => Math.ceil((to - from) / DAY);

export function paymentState(a: SubscriptionFields, now = Date.now()): PaymentState {
  const trial = parse(a.trialEndsAt);
  const expire = parse(a.willExpire);
  if (!a.subscriptionStatus && trial === null && expire === null) return 'none';
  if (trial !== null && trial > now && a.subscriptionStatus !== 'suspended') return 'trial';
  if (trial !== null && trial <= now && (expire === null || expire <= now)) return 'trial_expired';
  if ((expire !== null && expire <= now) || a.subscriptionStatus === 'suspended') return 'expired';
  return 'paid';
}

export function expiryInfo(a: SubscriptionFields, now = Date.now()) {
  const value = a.willExpire || a.trialEndsAt;
  const time = parse(value);
  if (!value || time === null) return null;
  const expired = time < now;
  return { value, expired, days: expired ? daysBetween(time, now) : daysBetween(now, time) };
}

/** Days left on a running trial, or null. */
export function trialDaysLeft(a: SubscriptionFields, now = Date.now()): number | null {
  const trial = parse(a.trialEndsAt);
  return trial !== null && trial > now ? daysBetween(now, trial) : null;
}
