import type { Tone } from '@/components/shared/status-tones';
import { camelizeKeys } from '@/lib/api/case';
import { formatDateTime } from '@/lib/format/date';

export const camel = <T>(raw: unknown): T => camelizeKeys<T>(raw);

/** Backend times are UTC without a zone; show them in Bangladesh time. */
export const fmtUtc = (s: string | null): string =>
  s ? formatDateTime(/[zZ]$|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`) : '—';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Day = (typeof DAYS)[number];
export const SCHOOL_DAYS: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu'];

// ── firmware ───────────────────────────────────────────────────────────

export type Vendor = 'openwrt' | 'mikrotik';

export interface FirmwareImage {
  id: number;
  vendor: Vendor;
  model: string;
  version: string;
  url: string;
  sha256: string;
  sizeBytes: number | null;
  releaseNotes: string | null;
  active: boolean;
  rollouts: number;
  createdAt: string;
}

export interface InventoryRow {
  spotId: number;
  spotName: string;
  code: string;
  deviceKind: Vendor;
  status: string;
  model: string | null;
  firmwareVersion: string | null;
  lastSeenAt: string | null;
}

export type RolloutStatus = 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
export type DeviceStatus =
  'queued' | 'pending' | 'downloading' | 'success' | 'failed' | 'skipped' | 'cancelled';

export interface Rollout {
  id: number;
  imageId: number;
  name: string;
  vendor: Vendor;
  model: string;
  version: string;
  status: RolloutStatus;
  pausedReason: string | null;
  batchSize: number;
  batchPercent: number | null;
  batchIntervalMinutes: number;
  failureThresholdPercent: number;
  minReports: number;
  deviceTimeoutMinutes: number;
  scheduledAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  currentBatch: number;
  nextBatchAt: string | null;
  createdAt: string;
  total: number;
  queued: number;
  pending: number;
  downloading: number;
  success: number;
  failed: number;
  skipped: number;
  cancelled: number;
}

export interface RolloutDevice {
  id: number;
  spotId: number;
  spotName: string | null;
  batchNo: number | null;
  status: DeviceStatus;
  fromVersion: string | null;
  currentVersion: string | null;
  message: string | null;
  releasedAt: string | null;
  offeredAt: string | null;
  reportedAt: string | null;
}

export interface RolloutDetail {
  rollout: Rollout;
  devices: RolloutDevice[];
}

export const rolloutTone = (s: RolloutStatus): Tone =>
  s === 'running'
    ? 'info'
    : s === 'completed'
      ? 'success'
      : s === 'paused'
        ? 'warning'
        : s === 'cancelled'
          ? 'danger'
          : 'neutral';

export const deviceTone = (s: DeviceStatus): Tone =>
  s === 'success'
    ? 'success'
    : s === 'failed'
      ? 'danger'
      : s === 'pending' || s === 'downloading'
        ? 'info'
        : s === 'skipped'
          ? 'warning'
          : 'neutral';

/** Share of devices done (success + failed + skipped), 0–100. */
export function rolloutProgress(
  r: Pick<Rollout, 'total' | 'success' | 'failed' | 'skipped' | 'cancelled'>,
): {
  done: number;
  ok: number;
  bad: number;
} {
  if (r.total <= 0) return { done: 0, ok: 0, bad: 0 };
  const pct = (n: number) => Math.round((n * 1000) / r.total) / 10;
  return {
    done: pct(r.success + r.failed + r.skipped + r.cancelled),
    ok: pct(r.success),
    bad: pct(r.failed),
  };
}

export function bytes(n: number | null): string {
  if (!n) return '—';
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

// ── speed schedule ─────────────────────────────────────────────────────

export interface SpeedWindow {
  id: number;
  spotId: number | null;
  spotName: string | null;
  label: string | null;
  days: Day[];
  dayMask: number;
  from: string;
  to: string;
  downKbps: number;
  upKbps: number;
  enabled: boolean;
}

export interface SpotSpeedNow {
  spotId: number;
  spotName: string;
  defaultDownKbps: number;
  defaultUpKbps: number;
  downKbps: number;
  upKbps: number;
  windowId: number | null;
}

export interface OwnerSpeedSchedule {
  spots: SpotSpeedNow[];
  windows: SpeedWindow[];
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** Does a weekly window cover hour `hour` (0–23) of day index `day` (0 = Mon)? */
export function coversHour(
  w: Pick<SpeedWindow, 'days' | 'from' | 'to'>,
  day: number,
  hour: number,
): boolean {
  const f = minutes(w.from);
  const t = minutes(w.to);
  const mid = hour * 60 + 30;
  const has = (d: number) => w.days.includes(DAYS[(d + 7) % 7]);
  if (f === t) return has(day);
  if (f < t) return has(day) && mid >= f && mid < t;
  return (has(day) && mid >= f) || (has(day - 1) && mid < t);
}

/** 7×24 grid of the first window covering each hour (spot windows win). */
export function weekGrid(windows: SpeedWindow[]): (SpeedWindow | null)[][] {
  const ordered = [
    ...windows.filter((w) => w.enabled && w.spotId !== null),
    ...windows.filter((w) => w.enabled && w.spotId === null),
  ];
  return DAYS.map((_, d) =>
    Array.from({ length: 24 }, (_, h) => ordered.find((w) => coversHour(w, d, h)) ?? null),
  );
}

export function mbps(kbps: number): string {
  return kbps >= 1024 ? `${Math.round((kbps / 1024) * 10) / 10} Mbps` : `${kbps} kbps`;
}

// ── DNS filter ─────────────────────────────────────────────────────────

export type DnsProvider = 'cleanbrowsing' | 'opendns' | 'custom';

export interface DnsProfile {
  id: number;
  name: string;
  blockAdult: boolean;
  blockGambling: boolean;
  blockMalware: boolean;
  blockSocial: boolean;
  safeSearch: boolean;
  provider: DnsProvider;
  customDns: string | null;
  blocklist: string | null;
  allowlist: string | null;
  isDefault: boolean;
  spots: number;
  createdAt: string;
}

export interface DnsAssignment {
  spotId: number;
  spotName: string;
  deviceKind: Vendor;
  profileId: number | null;
  profileName: string | null;
}

export interface DnsFilterConfig {
  profileId: number | null;
  name: string;
  servers: string[];
  blockDomains: string[];
  allowDomains: string[];
  safeSearch: boolean;
  safeSearchHosts: { domain: string; cname: string }[];
}

/** Lines / commas → clean domain list (mirrors the backend's cleaning). */
export function domainList(text: string): string[] {
  const out = new Set<string>();
  for (const raw of text.split(/[\s,]+/)) {
    let s = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '');
    s = s.split(/[/:?#]/)[0] ?? '';
    s = s.replace(/^\*\./, '').replace(/^\.+|\.+$/g, '');
    if (
      s.includes('.') &&
      s.length <= 253 &&
      s.split('.').every((l) => /^[a-z0-9][a-z0-9-]{0,62}$/.test(l))
    )
      out.add(s);
  }
  return [...out].sort();
}

// ── parental control ───────────────────────────────────────────────────

export interface ParentalRule {
  id: number;
  days: Day[];
  dayMask: number;
  from: string;
  to: string;
  enabled: boolean;
}

export interface ParentalDevice {
  id: number;
  customerId: number;
  customerName: string | null;
  macAddress: string;
  label: string;
  spotId: number | null;
  spotName: string | null;
  paused: boolean;
  pausedUntil: string | null;
  blockedNow: boolean;
  rules: ParentalRule[];
}

/** `aa-bb…` → `AA:BB:…`, or null when it is not a MAC. */
export function cleanMac(raw: string): string | null {
  const hex = raw.replace(/[^0-9a-f]/gi, '');
  if (hex.length !== 12 || /[^0-9a-f:\-. ]/i.test(raw.trim())) return null;
  return hex.toUpperCase().match(/.{2}/g)!.join(':');
}
