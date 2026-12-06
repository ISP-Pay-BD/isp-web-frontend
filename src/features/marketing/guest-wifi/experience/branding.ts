import type { CSSProperties } from 'react';

/** Captive-page look returned in `PortalInfo.experience.branding`. */
export interface Branding {
  logoUrl: string | null;
  primaryColor: string | null;
  backgroundStyle: 'dark' | 'light' | 'solid' | 'gradient' | 'image' | string;
  backgroundValue: string | null;
  welcomeText: string | null;
  termsText: string | null;
}

export type IdentityMode = 'phone_only' | 'phone_and_nid' | 'phone_and_name';

/** `#abc` / `#AABBCC` → `#aabbcc`; anything else → null. Mirrors the backend. */
export function normalizeHex(v: string | null | undefined): string | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((v ?? '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return `#${h.toLowerCase()}`;
}

/** Relative luminance (WCAG) of a hex colour, 0–1. */
export function luminance(hex: string): number {
  const h = normalizeHex(hex);
  if (!h) return 0;
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Text colour that reads on top of `hex`. */
export function readableText(hex: string): '#0f172a' | '#ffffff' {
  return luminance(hex) > 0.4 ? '#0f172a' : '#ffffff';
}

function safeUrl(u: string | null | undefined): string | null {
  const s = (u ?? '').trim();
  if (!/^https?:\/\/[^\s"'()\\]+$/i.test(s)) return null;
  return s;
}

/** A logo/media link the page may show (http/https only). */
export function safeHttpUrl(u: string | null | undefined): string | null {
  return safeUrl(u);
}

const SCRIM = 'linear-gradient(rgba(2,6,23,0.55), rgba(2,6,23,0.55))';

export interface BrandStyles {
  shell: CSSProperties;
  card: CSSProperties;
}

/**
 * Inline styles for the captive page. The page text is white, so bright
 * backgrounds get a dark scrim or a darker card instead of unreadable text.
 */
export function brandStyles(b: Branding | null | undefined): BrandStyles {
  const primary = normalizeHex(b?.primaryColor) ?? null;
  const vars: Record<string, string> = {};
  if (primary) {
    vars['--gw-primary'] = primary;
    vars['--gw-primary-fg'] = readableText(primary);
  }
  const shell: CSSProperties = { ...(vars as CSSProperties) };
  let card: CSSProperties = {};
  const value = b?.backgroundValue ?? null;
  switch (b?.backgroundStyle) {
    case 'light':
      shell.background = '#e2e8f0';
      card = { backgroundColor: 'rgba(15,23,42,0.88)' };
      break;
    case 'solid': {
      const c = normalizeHex(value);
      if (c) {
        shell.background = c;
        if (luminance(c) > 0.4) card = { backgroundColor: 'rgba(15,23,42,0.88)' };
      }
      break;
    }
    case 'gradient': {
      const c = normalizeHex(value);
      if (c) shell.background = `${SCRIM}, linear-gradient(160deg, ${primary ?? '#0f172a'}, ${c})`;
      break;
    }
    case 'image': {
      const u = safeUrl(value);
      if (u) {
        shell.backgroundImage = `${SCRIM}, url("${u}")`;
        shell.backgroundSize = 'cover';
        shell.backgroundPosition = 'center';
      }
      break;
    }
    default:
      break;
  }
  return { shell, card };
}

/** Spot override wins field by field; background style and value travel together. Mirrors the backend. */
export function mergeBranding(
  tenant: Branding,
  spot: Partial<Branding> | null | undefined,
): Branding {
  if (!spot) return tenant;
  const ownBg = !!spot.backgroundStyle;
  return {
    logoUrl: spot.logoUrl || tenant.logoUrl,
    primaryColor: spot.primaryColor || tenant.primaryColor,
    backgroundStyle: ownBg ? (spot.backgroundStyle as string) : tenant.backgroundStyle,
    backgroundValue: ownBg ? (spot.backgroundValue ?? null) : tenant.backgroundValue,
    welcomeText: spot.welcomeText || tenant.welcomeText,
    termsText: spot.termsText || tenant.termsText,
  };
}

/** NID digits when 10, 13 or 17 digits long; null otherwise. Mirrors the backend. */
export function nidDigits(v: string): string | null {
  const d = v.replace(/[\s-]/g, '');
  return /^(\d{10}|\d{13}|\d{17})$/.test(d) ? d : null;
}

/** The old 17-digit NID begins with the birth year. */
export function nidMatchesDob(nid: string, dob: string): boolean {
  if (nid.length !== 17) return true;
  return nid.slice(0, 4) === dob.slice(0, 4);
}

/** A person's name: 3–128 letters (any script), spaces and `.'-`. */
export function validFullName(v: string): boolean {
  const s = v.trim().replace(/\s+/g, ' ');
  return s.length >= 3 && s.length <= 128 && /^[\p{L}\p{M} .'-]+$/u.test(s) && /\p{L}/u.test(s);
}

/** Seconds still to watch, from the moment the ad started playing. */
export function adSecondsLeft(startedAtMs: number, nowMs: number, watchSeconds: number): number {
  return Math.max(0, Math.ceil(watchSeconds - (nowMs - startedAtMs) / 1000));
}

/** 4.26 → "4.3"; null → "–". */
export function ratingText(avg: number | null | undefined): string {
  return typeof avg === 'number' && Number.isFinite(avg) ? avg.toFixed(1) : '–';
}

export interface StoredDevice {
  token: string;
  id: number;
}

/** Newest first, no duplicates, at most `max` entries. */
export function pushDevice(list: StoredDevice[], entry: StoredDevice, max = 5): StoredDevice[] {
  return [entry, ...list.filter((d) => d.token !== entry.token)].slice(0, max);
}

/** Parses the stored device list, dropping anything malformed. */
export function parseDevices(raw: string | null): StoredDevice[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter(
      (d): d is StoredDevice =>
        !!d &&
        typeof (d as StoredDevice).token === 'string' &&
        typeof (d as StoredDevice).id === 'number',
    );
  } catch {
    return [];
  }
}
