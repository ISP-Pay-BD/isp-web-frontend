import { API_BASE_URL } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import type { PayMethod, PlanPrice } from './payments';
import type { PortalExperience } from './experience/api';

/**
 * Guest Wi-Fi captive page API. It uses plain fetch on purpose: the shared
 * `http` client attaches the staff/customer JWT, and a guest on a public
 * hotspot must never send that. The guest token lives per spot in localStorage.
 */

export interface PortalPlan {
  id: number;
  name: string;
  durationMinutes: number;
  dataLimitMb: number | null;
  priceCents: number;
}

export interface PortalInfo {
  spotCode: string;
  spotName: string;
  ssid: string;
  title: string | null;
  open: boolean;
  closedReason: 'disabled' | 'offline' | 'sharing_off' | 'schedule' | 'full' | null;
  trialMinutes: number;
  plans: PortalPlan[];
  bkash: boolean;
  /** Branding, identity mode, ads/reviews switches and the spot rating. */
  experience?: PortalExperience | null;
  /** Wallets this spot accepts (bkash | nagad | rocket). */
  methods?: string[];
  /** Price now vs the plan's normal price. */
  prices?: PlanPrice[];
  subscriptionPlans?: SubscriptionPlan[];
}

export interface SubscriptionPlan {
  id: number;
  name: string;
  days: number;
  priceCents: number;
  downKbps: number | null;
  upKbps: number | null;
}

export interface ActiveSubscription {
  id: number;
  planName: string | null;
  expiresAt: string;
  secondsLeft: number;
}

export interface ActivePass {
  id: number;
  kind: 'plan' | 'trial' | 'voucher' | 'subscription';
  planName: string | null;
  expiresAt: string;
  secondsLeft: number;
  dataLimitMb: number | null;
  usedMb: number;
}

export interface GuestMe {
  phone: string;
  trialAvailable: boolean;
  active: ActivePass | null;
  /** Monthly access at every spot of this ISP. */
  subscription?: ActiveSubscription | null;
}

/** What the router put in the redirect URL; needed to log the guest in. */
export type NasParams =
  | { kind: 'chilli'; uamip: string; uamport: number; challenge: string; userurl: string | null }
  | { kind: 'mikrotik'; linkLoginOnly: string; dst: string | null };

export class GuestApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const tokenKey = (code: string) => `guest-wifi:token:${code}`;
const nasKey = (code: string) => `guest-wifi:nas:${code}`;
const macKey = (code: string) => `guest-wifi:mac:${code}`;

function store(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const guestToken = {
  get: (code: string) => store()?.getItem(tokenKey(code)) ?? null,
  set: (code: string, token: string) => store()?.setItem(tokenKey(code), token),
  clear: (code: string) => store()?.removeItem(tokenKey(code)),
};

/**
 * Is `host` an address the hotspot router can have on the guest LAN?
 * Mirrors the backend check: a crafted `/wifi/CODE?link-login-only=https://evil/`
 * link must never be stored or used (L6-1).
 */
export function isLocalNasHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (h.includes(':')) return /^f[cd]/.test(h) || /^fe[89ab]/.test(h);
  if (!h.includes('.')) return h.length > 0;
  return ['.lan', '.local', '.home', '.home.arpa', '.internal', '.localdomain'].some((s) => h.endsWith(s));
}

function isLocalNasUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && !u.username && isLocalNasHost(u.hostname);
  } catch {
    return false;
  }
}

/** Reads CoovaChilli (`uamip`, `challenge`…) or MikroTik (`link-login-only`, `dst`) redirect params. */
export function readNasParams(search: URLSearchParams): NasParams | null {
  const uamip = search.get('uamip');
  const challenge = search.get('challenge');
  if (uamip && challenge) {
    if (!isLocalNasHost(uamip)) return null;
    const port = Number(search.get('uamport'));
    return {
      kind: 'chilli',
      uamip,
      uamport: Number.isInteger(port) && port > 0 && port < 65536 ? port : 3990,
      challenge,
      userurl: search.get('userurl'),
    };
  }
  const link = search.get('link-login-only') ?? search.get('link_login_only');
  if (link && isLocalNasUrl(link)) {
    return { kind: 'mikrotik', linkLoginOnly: link, dst: search.get('dst') };
  }
  return null;
}

/** The bKash return URL carries only `?payment=`, so keep the router params across the trip. */
export const nasMemory = {
  save: (code: string, p: NasParams) => store()?.setItem(nasKey(code), JSON.stringify(p)),
  load: (code: string): NasParams | null => {
    const raw = store()?.getItem(nasKey(code));
    if (!raw) return null;
    try {
      const p = JSON.parse(raw) as NasParams;
      if (p?.kind === 'chilli') return isLocalNasHost(p.uamip) ? p : null;
      if (p?.kind === 'mikrotik') return isLocalNasUrl(p.linkLoginOnly) ? p : null;
      return null;
    } catch {
      return null;
    }
  },
};

/** Device MAC from the router redirect (`mac`), sent as `X-Client-Mac` for the fraud rules. */
export const macMemory = {
  save: (code: string, mac: string | null) => {
    if (mac && /^[0-9a-f]{2}([:-]?[0-9a-f]{2}){5}$/i.test(mac)) store()?.setItem(macKey(code), mac);
  },
  load: (code: string) => store()?.getItem(macKey(code)) ?? null,
};

export function loginBody(p: NasParams) {
  return p.kind === 'chilli'
    ? {
        kind: 'chilli',
        uamip: p.uamip,
        uamport: p.uamport,
        challenge: p.challenge,
        userurl: p.userurl,
      }
    : { kind: 'mikrotik', link_login_only: p.linkLoginOnly, dst: p.dst };
}

/** "017 1234 5678" / "+8801712345678" → "01712345678"; null when not a BD mobile. */
export function cleanPhone(v: string): string | null {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
}

/** 3725 → "1:02:05", 125 → "2:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

async function call<T>(
  method: 'GET' | 'POST',
  path: string,
  code: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = guestToken.get(code);
  if (token) headers.Authorization = `Bearer ${token}`;
  const mac = macMemory.load(code);
  if (mac) headers['X-Client-Mac'] = mac;
  const res = await fetch(
    `${API_BASE_URL}/v1/guest-wifi/portal/${encodeURIComponent(code)}${path}`,
    {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
    },
  );
  let json: { success?: boolean; message?: string; data?: unknown } = {};
  try {
    json = await res.json();
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok || json.success === false) {
    if (res.status === 401) guestToken.clear(code);
    throw new GuestApiError(json.message || `Request failed (${res.status})`, res.status);
  }
  return camelizeKeys<T>(json.data);
}

export const guestApi = {
  info: (code: string) => call<PortalInfo>('GET', '', code),
  requestOtp: (code: string, phone: string) =>
    call<{ phone: string; resendAfterSecs: number }>('POST', '/otp', code, { phone }),
  verify: (code: string, phone: string, otp: string) =>
    call<{ token: string; phone: string }>('POST', '/verify', code, { phone, otp }),
  me: (code: string) => call<GuestMe>('GET', '/me', code),
  trial: (code: string) => call<ActivePass>('POST', '/trial', code, {}),
  buy: (code: string, planId: number, method: PayMethod = 'bkash') =>
    call<{ purchaseId: number; redirectUrl: string }>('POST', '/buy', code, {
      plan_id: planId,
      method,
    }),
  subscribe: (code: string, planId: number, method: PayMethod) =>
    call<{ purchaseId: number; redirectUrl: string }>('POST', '/subscribe', code, {
      plan_id: planId,
      method,
    }),
  voucher: (code: string, voucher: string) =>
    call<ActivePass>('POST', '/voucher', code, { code: voucher.trim().toUpperCase() }),
  login: (code: string, p: NasParams) =>
    call<{ url: string }>('POST', '/login', code, loginBody(p)),
};
