import { camelizeKeys } from '@/lib/api/case';
import type { Tone } from '@/components/shared/status-tones';

export const camel = <T>(raw: unknown): T => camelizeKeys<T>(raw);

export type TargetKind = 'guest_spot' | 'wireless_ap' | 'router';

export interface Incident {
  id: number;
  targetKind: TargetKind;
  targetId: number;
  targetName: string;
  ownerCustomerId: number | null;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt: string | null;
  durationSeconds: number;
  lastNotifiedAt: string | null;
  notifyCount: number;
  flaps: number;
}

export interface IncidentPage {
  items: Incident[];
  page: number;
  perPage: number;
  total: number;
  openSpots: number;
  openAps: number;
  openRouters: number;
}

export interface AlertSettings {
  alertEnabled: boolean;
  thresholdMinutes: number;
  watchSpots: boolean;
  watchAps: boolean;
  watchRouters: boolean;
  notifyInApp: boolean;
  notifySms: boolean;
  notifyPush: boolean;
  notifyOwner: boolean;
  alertPhone: string | null;
  quietEnabled: boolean;
  quietFrom: string | null;
  quietTo: string | null;
  renotifyMinutes: number;
  flapWindowMinutes: number;
}

export type FraudRule =
  | 'otp_phone'
  | 'otp_mac'
  | 'mac_many_phones'
  | 'phone_many_macs'
  | 'trial_farming'
  | 'payment_failures';

export type Severity = 'low' | 'medium' | 'high';

export interface FraudFlag {
  id: number;
  rule: FraudRule;
  subjectKind: 'phone' | 'mac' | 'spot';
  subject: string;
  severity: Severity;
  hits: number;
  detail: string | null;
  status: 'open' | 'dismissed' | 'blocked';
  firstSeenAt: string;
  lastSeenAt: string;
  resolvedAt: string | null;
}

export interface BlockEntry {
  id: number;
  kind: 'phone' | 'mac';
  value: string;
  reason: string | null;
  flagId: number | null;
  createdByName: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface FraudSettings {
  fraudEnabled: boolean;
  fraudEnforce: boolean;
  fraudWindowMinutes: number;
  maxOtpPerPhone: number;
  maxOtpPerMac: number;
  maxPhonesPerMac: number;
  maxMacsPerPhone: number;
  maxTrialsPerSpot: number;
  maxPaymentFailures: number;
}

export interface SessionLogRow {
  id: number;
  acctUniqueId: string;
  username: string;
  subjectKind: 'guest' | 'customer' | 'unknown';
  customerId: number | null;
  purchaseId: number | null;
  subscriberName: string | null;
  phone: string | null;
  mac: string | null;
  ipAddress: string | null;
  nasIp: string | null;
  nasName: string | null;
  spotId: number | null;
  spotName: string | null;
  startedAt: string | null;
  stoppedAt: string | null;
  bytesIn: number;
  bytesOut: number;
  terminateCause: string | null;
}

export interface SessionLogPage {
  items: SessionLogRow[];
  page: number;
  perPage: number;
  total: number;
  retentionDays: number;
}

export interface ExportAudit {
  id: number;
  userId: number;
  userName: string | null;
  filters: string;
  rowCount: number;
  createdAt: string;
}

export interface UsagePoint {
  at: string;
  bytesIn: number;
  bytesOut: number;
}

export interface UsageSeries {
  usernames: string[];
  from: string;
  to: string;
  bucketSecs: number;
  points: UsagePoint[];
  totalIn: number;
  totalOut: number;
  online: boolean;
  ipAddress: string | null;
  mac: string | null;
  sessionStartedAt: string | null;
}

export interface TopTalker {
  username: string;
  purchaseId: number | null;
  customerId: number | null;
  label: string | null;
  spotName: string | null;
  bytesIn: number;
  bytesOut: number;
  bps: number;
  online: boolean;
}

export const severityTone = (s: Severity): Tone =>
  s === 'high' ? 'danger' : s === 'medium' ? 'warning' : 'info';

export const flagStatusTone = (s: FraudFlag['status']): Tone =>
  s === 'open' ? 'warning' : s === 'blocked' ? 'danger' : 'neutral';
