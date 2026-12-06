/**
 * Payment helpers for the guest Wi-Fi captive page: which wallets the guest
 * can pay with, the remembered choice, and how a time-of-day price compares
 * with the plan's normal price.
 */

export type PayMethod = 'bkash' | 'nagad' | 'rocket';

export const PAY_METHODS: readonly PayMethod[] = ['bkash', 'nagad', 'rocket'];

export const METHOD_LABEL: Record<PayMethod, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
};

export function isPayMethod(v: unknown): v is PayMethod {
  return typeof v === 'string' && (PAY_METHODS as readonly string[]).includes(v);
}

/** Wallets the spot accepts; older servers only send the `bkash` flag. */
export function availableMethods(info: {
  methods?: string[] | null;
  bkash?: boolean;
}): PayMethod[] {
  if (Array.isArray(info.methods)) {
    return PAY_METHODS.filter((m) => info.methods!.includes(m));
  }
  return info.bkash ? ['bkash'] : [];
}

/** The remembered wallet when it is still offered, else the first one. */
export function pickMethod(methods: PayMethod[], saved: string | null): PayMethod | null {
  if (saved && isPayMethod(saved) && methods.includes(saved)) return saved;
  return methods[0] ?? null;
}

const METHOD_KEY = 'guest-wifi:method';

export const methodMemory = {
  load: (): string | null => {
    try {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(METHOD_KEY);
    } catch {
      return null;
    }
  },
  save: (m: PayMethod) => {
    try {
      window.localStorage.setItem(METHOD_KEY, m);
    } catch {
      // private mode: nothing to remember
    }
  },
};

export interface PlanPrice {
  planId: number;
  basePriceCents: number;
  priceCents: number;
  ruleId: number | null;
  ruleName: string | null;
}

/** 'peak' when the price now is above normal, 'offpeak' below, null when equal or unknown. */
export function priceTrend(price: PlanPrice | undefined): 'peak' | 'offpeak' | null {
  if (!price || price.priceCents === price.basePriceCents) return null;
  return price.priceCents > price.basePriceCents ? 'peak' : 'offpeak';
}

/** Whole days left, rounding up: 1 second left still reads "1 day". */
export function daysLeft(seconds: number): number {
  return seconds > 0 ? Math.ceil(seconds / 86_400) : 0;
}
