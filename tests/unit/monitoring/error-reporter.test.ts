import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildErrorReport, reportError, resetErrorReporter, stripQuery } from '@/lib/monitoring/error-reporter';

describe('error reporter', () => {
  const original = process.env.NEXT_PUBLIC_ERROR_REPORT_URL;

  beforeEach(() => {
    resetErrorReporter();
    vi.restoreAllMocks();
  });
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_ERROR_REPORT_URL;
    else process.env.NEXT_PUBLIC_ERROR_REPORT_URL = original;
    vi.unstubAllGlobals();
  });

  it('strips query strings and fragments', () => {
    expect(stripQuery('https://a.b/c?token=x#y')).toBe('https://a.b/c');
    expect(stripQuery('https://a.b/c#y')).toBe('https://a.b/c');
    expect(stripQuery('https://a.b/c')).toBe('https://a.b/c');
  });

  it('builds a report with digest and context', () => {
    const err = Object.assign(new Error('boom'), { digest: 'abc' });
    const r = buildErrorReport(err, { boundary: 'app' });
    expect(r).toMatchObject({ message: 'boom', name: 'Error', digest: 'abc', context: { boundary: 'app' } });
    expect(r.url).not.toContain('?');
    expect(buildErrorReport('plain').name).toBe('NonError');
  });

  it('logs to the console when no endpoint is configured', () => {
    delete process.env.NEXT_PUBLIC_ERROR_REPORT_URL;
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    reportError(new Error('local'));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('sends through sendBeacon and dedupes identical errors', () => {
    process.env.NEXT_PUBLIC_ERROR_REPORT_URL = 'https://errors.example/collect';
    const beacon = vi.fn<(url: string, data?: BodyInit | null) => boolean>(() => true);
    vi.stubGlobal('navigator', { ...navigator, sendBeacon: beacon, userAgent: 'test' });
    reportError(new Error('same'));
    reportError(new Error('same'));
    reportError(new Error('other'));
    expect(beacon).toHaveBeenCalledTimes(2);
    expect(beacon.mock.calls[0]?.[0]).toBe('https://errors.example/collect');
  });

  it('falls back to fetch keepalive and never throws', async () => {
    process.env.NEXT_PUBLIC_ERROR_REPORT_URL = 'https://errors.example/collect';
    vi.stubGlobal('navigator', { userAgent: 'test' });
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(() => Promise.reject(new Error('offline')));
    vi.stubGlobal('fetch', fetchMock);
    expect(() => reportError(new Error('net'))).not.toThrow();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://errors.example/collect',
      expect.objectContaining({ method: 'POST', keepalive: true }),
    );
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body).toMatchObject({ message: 'net', name: 'Error' });
    await Promise.resolve();
  });
});
