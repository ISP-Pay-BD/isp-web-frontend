export type RemoteStatus = 'requested' | 'pending' | 'paired' | 'ended' | 'expired';

export interface RemoteSession {
  id: number;
  customerId: number | null;
  customerName: string | null;
  createdBy: number;
  routerUrl: string;
  status: RemoteStatus;
  relayInfo: string | null;
  note: string | null;
  pairExpiresAt: string;
  expiresAt: string | null;
  pairedAt: string | null;
  endedAt: string | null;
  endReason: string | null;
  requestsRelayed: number;
  bytesRelayed: number;
  createdAt: string;
  relayOnline: boolean;
  /** The pairing phone was logged in as this session's customer. */
  pairerVerified?: boolean;
  /** Opening needs the customer's 4-digit code (granted from the old app). */
  needsCode?: boolean;
  openedByName?: string | null;
}

export interface CreatedRemote {
  session: RemoteSession;
  code: string;
}

export interface RemoteEvent {
  id: number;
  kind: string;
  detail: string | null;
  createdAt: string;
}

/** Server times are UTC without a zone; read them as UTC. */
export function utcMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const iso = value.includes('T') ? value : value.replace(' ', 'T');
  const ms = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(ms) ? null : ms;
}

/** Seconds until the session's current deadline (pairing window or session end). */
export function secondsLeft(s: RemoteSession, now = Date.now()): number {
  const deadline = s.status === 'paired' ? utcMs(s.expiresAt) : utcMs(s.pairExpiresAt);
  if (deadline == null) return 0;
  return Math.max(0, Math.floor((deadline - now) / 1000));
}

export function mmss(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** "123456" → "123 456" so it is easy to read out on the phone. */
export function spacedCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

export function isLive(s: RemoteSession): boolean {
  return s.status === 'requested' || s.status === 'pending' || s.status === 'paired';
}

export function statusTone(s: RemoteSession): 'success' | 'warning' | 'info' | 'neutral' {
  if (s.status === 'paired') return s.relayOnline ? 'success' : 'warning';
  if (s.status === 'requested') return 'warning';
  if (s.status === 'pending') return 'info';
  return 'neutral';
}

/** Same LAN rule the server applies, so the form can warn before sending. */
export function lanUrlOk(value: string): boolean {
  let u: URL;
  try {
    u = new URL(value.trim());
  } catch {
    return false;
  }
  if (
    !['http:', 'https:'].includes(u.protocol) ||
    u.username ||
    (u.pathname !== '/' && u.pathname !== '') ||
    // `port` is empty for 80 / 443.
    !['', '80', '443', '8080', '8443'].includes(u.port)
  )
    return false;
  const h = u.hostname.toLowerCase();
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254)
    );
  }
  return (
    h.endsWith('.lan') ||
    h.endsWith('.local') ||
    h.endsWith('.home') ||
    [
      'tplinkwifi.net',
      'tplinklogin.net',
      'routerlogin.net',
      'router.asus.com',
      'miwifi.com',
    ].includes(h)
  );
}

/** The customer router's own panel, by its client IP (as the old customer page did). */
export function routerPanelUrl(ip: string | null | undefined): string | null {
  const v4 = ip?.trim().match(/^(\d{1,3})(\.\d{1,3}){3}$/);
  return v4 && v4[0].split('.').every((n) => Number(n) <= 255) ? `http://${v4[0]}` : null;
}
