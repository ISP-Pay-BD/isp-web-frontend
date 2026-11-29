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
