import type { SessionFilters } from './hooks/useNetworkWatch';
import type { UsagePoint } from './types';

/** Seconds → "45s", "12m", "3h 05m", "2d 4h". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** Bits per second → "820 bps", "4.2 Mbps". */
export function formatBps(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return '0 bps';
  const units = ['bps', 'Kbps', 'Mbps', 'Gbps'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bps) / Math.log(1000)));
  const v = bps / 1000 ** i;
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/** Query params for the connection log: blanks dropped, snake_case keys. */
export function sessionParams(f: SessionFilters, page?: number, perPage?: number) {
  const clean = (v: string) => (v.trim() === '' ? undefined : v.trim());
  return {
    phone: clean(f.phone),
    mac: clean(f.mac),
    ip: clean(f.ip),
    from: clean(f.from),
    to: clean(f.to),
    page,
    per_page: perPage,
  };
}

export interface ChartPoint {
  time: string;
  download: number;
  upload: number;
}

/**
 * Backend points → chart rows with a local HH:MM label. `bytesOut` is what the
 * NAS sent to the subscriber (download), `bytesIn` what it received (upload).
 */
export function toChartPoints(points: UsagePoint[], locale = 'en-GB'): ChartPoint[] {
  return points.map((p) => {
    const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(p.at) ? p.at : `${p.at}Z`;
    const time = new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    return { time, download: p.bytesOut, upload: p.bytesIn };
  });
}

/** "HH:MM" from an `<input type="time">`, or null when empty. */
export const timeOrNull = (v: string) => (v.trim() === '' ? null : v.trim().slice(0, 5));
