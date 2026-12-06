import { camelizeKeys } from '@/lib/api/case';
import { formatDateTime } from '@/lib/format';

/** `radius_settings` — the tenant's AAA policy. */
export interface RadiusSettings {
  enabled: boolean;
  serverHost: string | null;
  authPort: number;
  acctPort: number;
  /** `reject` refuses expired users; `pool` lets them in on the "please pay" pool at a crawl. */
  expiredAction: 'reject' | 'pool';
  expiredPool: string | null;
  simultaneousUse: number;
  interimInterval: number;
  lastFullSyncAt: string | null;
  lastSyncCheckpoint: string | null;
}

export interface RadiusStatus {
  settings: RadiusSettings;
  nasCount: number;
  syncedUsers: number;
  onlineSessions: number;
  authAccepts24h: number;
  authRejects24h: number;
  /** null = not probed (RADIUS off, no host, or no probe secret on the API). */
  serverReachable: boolean | null;
  serverLatencyMs: number | null;
  serverError: string | null;
}

export interface Nas {
  id: number;
  routerId: number | null;
  routerName: string | null;
  nasname: string;
  shortname: string | null;
  type: string;
  description: string | null;
  coaPort: number;
  status: 'active' | 'disabled' | string;
  onlineSessions: number;
  lastAccountingAt: string | null;
  createdAt: string;
}

export interface RadiusSession {
  radacctid: number;
  acctsessionid: string;
  username: string;
  customerId: number | null;
  customerName: string | null;
  nasipaddress: string;
  framedipaddress: string;
  callingstationid: string;
  acctstarttime: string | null;
  acctupdatetime: string | null;
  acctstoptime: string | null;
  acctsessiontime: number | null;
  acctinputoctets: number | null;
  acctoutputoctets: number | null;
  acctterminatecause: string;
}

export interface Paged<T> {
  items: T[];
  page: number;
  perPage: number;
  total: number;
}

export interface UsageBucket {
  bucket: string;
  sessions: number;
  users: number;
  inputBytes: number;
  outputBytes: number;
  onlineSeconds: number;
}

export interface TopUser {
  username: string;
  customerId: number | null;
  customerName: string | null;
  sessions: number;
  inputBytes: number;
  outputBytes: number;
}

export interface UsageReport {
  buckets: UsageBucket[];
  topUsers: TopUser[];
}

export interface AuthLogRow {
  id: number;
  username: string;
  reply: string;
  nasipaddress: string;
  callingstationid: string;
  authdate: string;
}

export interface CoaLogRow {
  id: number;
  username: string;
  kind: 'disconnect' | 'coa' | string;
  result: string;
  detail: string | null;
  createdAt: string;
}

/** What the NAS said to a Disconnect / CoA: `ack`, `partial`, `nak`, `no_answer` or `no_session`. */
export interface CoaResult {
  result: string;
  detail: string;
  sessionsTargeted: number;
}

export interface SyncResult {
  synced: number;
  removed: number;
  skippedNoPassword: number;
  disconnected: number;
}

export interface RadAttr {
  attribute: string;
  op: string;
  value: string;
}

export interface SpeedOverride {
  id: number;
  rateLimit: string;
  reason: string | null;
  startsAt: string;
  endsAt: string | null;
}

export interface CustomerRadiusView {
  username: string | null;
  check: RadAttr[];
  reply: RadAttr[];
  groups: string[];
  speedOverride: SpeedOverride | null;
  online: RadiusSession[];
  recent: RadiusSession[];
}

export interface CustomerSyncResult {
  outcome: 'written' | 'removed' | 'no_password';
  live: boolean;
}

export const camel = <T>(raw: unknown): T => camelizeKeys<T>(raw);

/** Seconds → "2d 3h", "4h 12m", "35m". */
export function formatDuration(seconds: number | null | undefined): string {
  const s = Math.max(0, Math.floor(seconds ?? 0));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** Live session length: stored time for closed sessions, now − start for open ones. */
export function sessionSeconds(s: RadiusSession, now = Date.now()): number {
  if (s.acctstoptime || !s.acctstarttime) return s.acctsessiontime ?? 0;
  const started = Date.parse(`${s.acctstarttime.replace(' ', 'T')}Z`);
  return Number.isFinite(started) ? Math.max(0, (now - started) / 1000) : (s.acctsessiontime ?? 0);
}

export function coaTone(result: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (result === 'ack') return 'success';
  if (result === 'partial' || result === 'no_session') return 'warning';
  if (result === 'nak' || result === 'no_answer') return 'danger';
  return 'neutral';
}

/** The API sends UTC timestamps without a zone; show them in the viewer's time. */
export function when(value: string | null | undefined): string {
  if (!value) return '—';
  const iso = value.includes('T') ? value : value.replace(' ', 'T');
  return formatDateTime(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
}
