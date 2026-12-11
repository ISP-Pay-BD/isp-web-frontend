import { describe, expect, it } from 'vitest';
import { createRemoteBody } from '@/features/admin/remote-access/hooks/useRemoteAccess';
import {
  isLive,
  lanUrlOk,
  routerPanelUrl,
  mmss,
  secondsLeft,
  spacedCode,
  statusTone,
  utcMs,
  type RemoteSession,
} from '@/features/admin/remote-access/types';

const base: RemoteSession = {
  id: 1,
  customerId: null,
  customerName: null,
  createdBy: 1,
  routerUrl: 'http://192.168.0.1/',
  status: 'pending',
  relayInfo: null,
  note: null,
  pairExpiresAt: '2026-12-06 10:10:00',
  expiresAt: null,
  pairedAt: null,
  endedAt: null,
  endReason: null,
  requestsRelayed: 0,
  bytesRelayed: 0,
  createdAt: '2026-12-06 10:00:00',
  relayOnline: false,
};

describe('remote access helpers', () => {
  it('reads server times as UTC', () => {
    expect(utcMs('2026-12-06 10:00:00')).toBe(Date.UTC(2026, 11, 6, 10, 0, 0));
    expect(utcMs('2026-12-06T10:00:00Z')).toBe(Date.UTC(2026, 11, 6, 10, 0, 0));
    expect(utcMs(null)).toBeNull();
    expect(utcMs('not a date')).toBeNull();
  });

  it('counts down to the pairing window, then to the session end', () => {
    const now = Date.UTC(2026, 11, 6, 10, 5, 0);
    expect(secondsLeft(base, now)).toBe(300);
    const paired = { ...base, status: 'paired' as const, expiresAt: '2026-12-06 10:35:00' };
    expect(secondsLeft(paired, now)).toBe(1800);
    expect(secondsLeft({ ...paired, expiresAt: null }, now)).toBe(0);
    expect(secondsLeft(base, Date.UTC(2026, 11, 6, 11, 0, 0))).toBe(0);
  });

  it('formats a countdown and the code', () => {
    expect(mmss(0)).toBe('00:00');
    expect(mmss(1799)).toBe('29:59');
    expect(spacedCode('123456')).toBe('123 456');
    expect(spacedCode('12')).toBe('12');
  });

  it('knows live sessions and their colour', () => {
    expect(isLive(base)).toBe(true);
    expect(isLive({ ...base, status: 'ended' })).toBe(false);
    expect(statusTone(base)).toBe('info');
    expect(statusTone({ ...base, status: 'paired', relayOnline: true })).toBe('success');
    expect(statusTone({ ...base, status: 'paired' })).toBe('warning');
    expect(statusTone({ ...base, status: 'expired' })).toBe('neutral');
  });

  it('accepts only LAN router addresses, like the server', () => {
    expect(lanUrlOk('http://192.168.0.1')).toBe(true);
    expect(lanUrlOk('http://10.0.0.1/')).toBe(true);
    expect(lanUrlOk('https://172.20.1.1')).toBe(true);
    expect(lanUrlOk('http://tplinkwifi.net')).toBe(true);
    expect(lanUrlOk('http://router.lan')).toBe(true);
    expect(lanUrlOk('http://8.8.8.8')).toBe(false);
    expect(lanUrlOk('http://172.32.0.1')).toBe(false);
    expect(lanUrlOk('http://example.com')).toBe(false);
    expect(lanUrlOk('http://192.168.0.1/admin')).toBe(false);
    expect(lanUrlOk('ftp://192.168.0.1')).toBe(false);
    expect(lanUrlOk('http://user@192.168.0.1')).toBe(false);
    expect(lanUrlOk('nonsense')).toBe(false);
  });

  it('maps the create form to the API body', () => {
    expect(
      createRemoteBody({ customerId: 7, routerUrl: ' http://192.168.1.1 ', note: '' }),
    ).toEqual({
      customer_id: 7,
      router_url: 'http://192.168.1.1',
      note: null,
    });
    expect(createRemoteBody({ customerId: null, routerUrl: '', note: 'wifi pass' })).toEqual({
      customer_id: null,
      router_url: null,
      note: 'wifi pass',
    });
  });
});

describe('remote support gaps (REMOTE-GAP)', () => {
  it('treats a customer request as live and counts its waiting time', () => {
    const requested = { ...base, status: 'requested' as const };
    expect(isLive(requested)).toBe(true);
    expect(statusTone(requested)).toBe('warning');
    expect(secondsLeft(requested, Date.UTC(2026, 11, 6, 10, 5, 0))).toBe(300);
  });

  it('accepts only router ports, like the server', () => {
    expect(lanUrlOk('https://192.168.1.1:8443')).toBe(true);
    expect(lanUrlOk('http://192.168.0.1:5000')).toBe(false);
  });

  it('links straight to the customer router IP', () => {
    expect(routerPanelUrl('10.20.30.40')).toBe('http://10.20.30.40');
    expect(routerPanelUrl('10.20.30.40/32')).toBeNull();
    expect(routerPanelUrl('evil.example')).toBeNull();
    expect(routerPanelUrl(null)).toBeNull();
  });
});
