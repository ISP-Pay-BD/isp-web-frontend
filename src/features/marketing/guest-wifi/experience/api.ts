import { API_BASE_URL } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import { GuestApiError, guestToken, type ActivePass } from '../api';
import {
  parseDevices,
  pushDevice,
  type Branding,
  type IdentityMode,
  type StoredDevice,
} from './branding';

/**
 * Guest experience calls for the captive page (ads, remember-me, reviews,
 * identity). Plain fetch with the guest token only, like `../api`.
 */

export interface RatingSummary {
  average: number | null;
  count: number;
}

export interface PortalExperience {
  branding: Branding;
  identityMode: IdentityMode;
  adsEnabled: boolean;
  reviewsEnabled: boolean;
  rememberDays: number;
  rating: RatingSummary;
}

export interface AdOffer {
  campaignId: number;
  title: string;
  mediaKind: 'image' | 'video';
  mediaUrl: string;
  clickUrl: string | null;
  watchSeconds: number;
  freeMinutes: number;
}

export interface AdView {
  viewToken: string;
  ad: AdOffer;
}

export interface GuestDevice {
  id: number;
  label: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
}

export interface ReviewablePass {
  purchaseId: number;
  kind: string;
  planName: string | null;
  spotName: string | null;
  activatedAt: string | null;
}

export interface IdentityStatus {
  mode: IdentityMode;
  required: boolean;
  status: 'verified' | 'rejected' | null;
  fullName: string | null;
  nidMasked: string | null;
  note: string | null;
}

const DEVICES_KEY = 'guest-wifi:devices';

function store(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Remember-me tokens of this browser, shared by every spot (any tenant). */
export const deviceStore = {
  list: (): StoredDevice[] => parseDevices(store()?.getItem(DEVICES_KEY) ?? null),
  add: (d: StoredDevice) =>
    store()?.setItem(DEVICES_KEY, JSON.stringify(pushDevice(deviceStore.list(), d))),
  removeId: (id: number) =>
    store()?.setItem(DEVICES_KEY, JSON.stringify(deviceStore.list().filter((d) => d.id !== id))),
  /** "Not you?": this browser stops signing in by itself. */
  clear: () => store()?.removeItem(DEVICES_KEY),
};

async function call<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  code: string,
  body?: unknown,
  withToken = true,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = withToken ? guestToken.get(code) : null;
  if (token) headers.Authorization = `Bearer ${token}`;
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
    throw new GuestApiError(json.message || `Request failed (${res.status})`, res.status);
  }
  return camelizeKeys<T>(json.data);
}

export const experienceApi = {
  nextAd: (code: string) => call<AdOffer | null>('GET', '/ads/next', code),
  startAd: (code: string) => call<AdView>('POST', '/ads/start', code),
  clickAd: (code: string, viewToken: string) =>
    call<boolean>('POST', '/ads/click', code, { view_token: viewToken }),
  completeAd: (code: string, viewToken: string) =>
    call<ActivePass>('POST', '/ads/complete', code, { view_token: viewToken }),
  remember: (code: string) =>
    call<{ id: number; deviceToken: string; label: string; expiresAt: string }>(
      'POST',
      '/remember',
      code,
    ),
  autoLogin: (code: string, tokens: string[]) =>
    call<{ token: string; phone: string; deviceId: number }>(
      'POST',
      '/auto-login',
      code,
      { device_tokens: tokens },
      false,
    ),
  devices: (code: string) => call<GuestDevice[]>('GET', '/devices', code),
  forgetDevice: (code: string, id: number) => call<boolean>('DELETE', `/devices/${id}`, code),
  pendingReviews: (code: string) => call<ReviewablePass[]>('GET', '/reviews/pending', code),
  review: (code: string, purchaseId: number, rating: number, comment: string) =>
    call<boolean>('POST', '/reviews', code, {
      purchase_id: purchaseId,
      rating,
      comment: comment.trim() || null,
    }),
  identity: (code: string) => call<IdentityStatus>('GET', '/identity', code),
  submitIdentity: (code: string, body: { fullName?: string; nid?: string; dob?: string }) =>
    call<IdentityStatus>('POST', '/identity', code, {
      full_name: body.fullName?.trim() || null,
      nid: body.nid?.trim() || null,
      dob: body.dob || null,
    }),
};

/** After OTP: remember this browser; failures are silent (sign-in still worked). */
export async function rememberThisDevice(code: string): Promise<void> {
  try {
    const r = await experienceApi.remember(code);
    deviceStore.add({ token: r.deviceToken, id: r.id });
  } catch {
    // remember-me is a convenience
  }
}
