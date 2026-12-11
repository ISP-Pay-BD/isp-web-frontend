/** Date / time formatters — Bangladesh locale defaults */

import { dateLocale, isBangla } from './locale';

const BD_TZ = 'Asia/Dhaka';

export function formatDate(
  value: string | Date | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(dateLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: BD_TZ,
    ...options,
  }).format(date);
}

export function formatDateTime(value: string | Date | number): string {
  return formatDate(value, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateIso(value: string | Date | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/** Calendar YYYY-MM-DD in Asia/Dhaka (UTC+6), never UTC. */
export function formatDhakaDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: BD_TZ }).format(date);
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Attendance punches are stored in UTC and sent without an offset
 * (`YYYY-MM-DDTHH:MM:SS`). Returns the same instant as browser-local
 * `YYYY-MM-DD HH:MM:SS`; anything without a time part is returned unchanged.
 */
export function utcToLocal(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value)) return value;
  const d = new Date(`${value.replace(' ', 'T')}Z`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Inverse of `utcToLocal`, for sending an edited local time back. */
export function localToUtc(value: string): string {
  const d = new Date(value.replace(' ', 'T'));
  if (!value || Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/** Relative short label e.g. "in 3 days" / "2 days ago" */
export function formatRelativeDays(value: string | Date | number, now = new Date()): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = date.getTime() - now.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (isBangla()) {
    if (days === 0) return 'আজ';
    if (days === 1) return 'আগামীকাল';
    if (days === -1) return 'গতকাল';
    return days > 1 ? `${days} দিন পরে` : `${Math.abs(days)} দিন আগে`;
  }
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  if (days > 1) return `in ${days} days`;
  return `${Math.abs(days)} days ago`;
}
