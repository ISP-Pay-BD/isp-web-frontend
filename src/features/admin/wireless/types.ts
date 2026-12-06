import { camelizeKeys } from '@/lib/api/case';

/** Mirrors `modules/wireless/domain.rs` (snake_case camelized). */
export interface WirelessSite {
  id: number;
  name: string;
  controllerRouterId: number | null;
  controllerName: string | null;
  controllerKind: 'capsman_v7' | 'capsman_v6';
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: 'active' | 'paused';
  lastPolledAt: string | null;
  lastPollError: string | null;
  /** idle | pending | queued | applied | failed */
  applyStatus: string;
  appliedAt: string | null;
  alertPhone: string | null;
  apTotal: number;
  apUp: number;
  clients: number;
}

export interface AccessPoint {
  id: number;
  siteId: number;
  siteName: string | null;
  name: string;
  macAddress: string;
  identity: string | null;
  model: string | null;
  firmware: string | null;
  ipAddress: string | null;
  environment: 'indoor' | 'outdoor';
  latitude: number | null;
  longitude: number | null;
  status: 'up' | 'down' | 'unknown';
  clients: number;
  channel: string | null;
  txPower: string | null;
  uptime: string | null;
  lastSeenAt: string | null;
  wentDownAt: string | null;
  notes: string | null;
}

export interface Ssid {
  id: number;
  siteId: number;
  ssid: string;
  security: 'open' | 'wpa2' | 'wpa3';
  passphraseSet: boolean;
  band: '2ghz' | '5ghz' | 'both';
  vlanId: number | null;
  isGuest: boolean;
  hidden: boolean;
  clientIsolation: boolean;
  maxClients: number | null;
  rateLimit: string | null;
  scheduleEnabled: boolean;
  scheduleDays: string | null;
  scheduleFrom: string | null;
  scheduleTo: string | null;
  enabled: boolean;
  liveEnabled: boolean | null;
}

export interface WirelessClient {
  macAddress: string;
  siteId: number;
  apId: number | null;
  apName: string | null;
  ssid: string | null;
  signalDbm: number | null;
  txRate: string | null;
  rxRate: string | null;
  uptime: string | null;
  bytesIn: number;
  bytesOut: number;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface UsagePoint {
  bucket: string;
  bytesIn: number;
  bytesOut: number;
  peakClients: number;
  uniqueClients: number;
}

export interface ApUsage {
  apId: number;
  apName: string | null;
  bytesIn: number;
  bytesOut: number;
  peakClients: number;
}

export interface WirelessUsageReport {
  points: UsagePoint[];
  byAp: ApUsage[];
}

export interface WirelessAlert {
  id: number;
  siteId: number;
  siteName: string | null;
  apId: number | null;
  apName: string | null;
  kind: 'ap_down' | 'ap_up' | 'poll_failed' | string;
  message: string;
  notified: boolean;
  resolvedAt: string | null;
  createdAt: string;
}

export interface WirelessOverview {
  sites: number;
  apsTotal: number;
  apsUp: number;
  apsDown: number;
  clientsNow: number;
  uniqueClientsToday: number;
  bytesToday: number;
  openAlerts: number;
  guestSsidsOn: number;
}

export interface PollSummary {
  apsSeen: number;
  apsDiscovered: number;
  clients: number;
  wentDown: number;
  cameUp: number;
  scheduleChanges: number;
  error: string | null;
}

export const camel = <T>(raw: unknown): T => camelizeKeys<T>(raw);

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** dBm → rough quality bucket for colouring. */
export function signalTone(dbm: number | null): 'success' | 'warning' | 'danger' | 'neutral' {
  if (dbm === null) return 'neutral';
  if (dbm >= -65) return 'success';
  if (dbm >= -75) return 'warning';
  return 'danger';
}

/** `HH:MM:SS` → `HH:MM`. */
export const hhmm = (v: string | null) => (v ? v.slice(0, 5) : '');

/** Is the SSID broadcasting the way it was last told, or is a change waiting? */
export function ssidState(s: Ssid): 'live' | 'off' | 'pending' {
  if (s.liveEnabled === null) return 'pending';
  return s.liveEnabled ? 'live' : 'off';
}
