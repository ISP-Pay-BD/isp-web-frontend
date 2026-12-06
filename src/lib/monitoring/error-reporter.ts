/**
 * Vendor-neutral error reporting (FS-4). When `NEXT_PUBLIC_ERROR_REPORT_URL` is set the error is
 * POSTed there as JSON (sendBeacon, else fetch keepalive); otherwise it is logged to the console.
 * Never throws, and identical errors inside a short window are sent once.
 */
export interface ErrorReport {
  message: string;
  name: string;
  stack: string | null;
  digest: string | null;
  url: string | null;
  userAgent: string | null;
  timestamp: string;
  context: Record<string, unknown> | null;
}

const DEDUPE_WINDOW_MS = 10_000;
const recent = new Map<string, number>();

/** Origin + path only: query strings and fragments can carry tokens or personal data. */
export function stripQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

export function buildErrorReport(error: unknown, context?: Record<string, unknown>): ErrorReport {
  const err = error instanceof Error ? error : null;
  const digest = err && 'digest' in err && typeof (err as { digest?: unknown }).digest === 'string' ? (err as { digest: string }).digest : null;
  return {
    message: err ? err.message : String(error),
    name: err ? err.name : 'NonError',
    stack: err?.stack ?? null,
    digest,
    url: typeof window !== 'undefined' && window.location ? stripQuery(window.location.href) : null,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    timestamp: new Date().toISOString(),
    context: context ?? null,
  };
}

function isDuplicate(report: ErrorReport, now: number): boolean {
  for (const [key, at] of recent) if (now - at > DEDUPE_WINDOW_MS) recent.delete(key);
  const key = `${report.name}|${report.message}|${report.digest ?? ''}|${report.url ?? ''}`;
  if (recent.has(key)) return true;
  recent.set(key, now);
  return false;
}

/** Test hook: forget the dedupe window. */
export function resetErrorReporter(): void {
  recent.clear();
}

export function reportError(error: unknown, context?: Record<string, unknown>): void {
  try {
    const report = buildErrorReport(error, context);
    if (isDuplicate(report, Date.now())) return;
    const endpoint = process.env.NEXT_PUBLIC_ERROR_REPORT_URL;
    if (!endpoint) {
      console.error(error);
      return;
    }
    const body = JSON.stringify(report);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }))) return;
    }
    if (typeof fetch === 'function') {
      void fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'omit' }).catch(() => {
        /* reporting must never break the page */
      });
      return;
    }
    console.error(error);
  } catch {
    /* never throw from the reporter */
  }
}
