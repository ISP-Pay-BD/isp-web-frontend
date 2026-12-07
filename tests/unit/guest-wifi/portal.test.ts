import { afterEach, describe, expect, it, vi } from 'vitest';

// Node's experimental global localStorage shadows jsdom's and is undefined
// without --localstorage-file, so give the suite an in-memory store.
vi.hoisted(() => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true });
  }
});
import {
  cleanPhone,
  clock,
  guestToken,
  isLocalNasHost,
  loginBody,
  nasMemory,
  readNasParams,
} from '@/features/marketing/guest-wifi/api';
import {
  payoutBody,
  payoutError,
  sharingBody,
  sharingError,
} from '@/features/customer/guest-wifi/hooks/useOwnerGuestWifi';

describe('captive page: router redirect params', () => {
  it('reads a CoovaChilli redirect', () => {
    const p = readNasParams(
      new URLSearchParams(
        'res=notyet&uamip=10.1.0.1&uamport=3990&challenge=abc123&userurl=http%3A%2F%2Fexample.com%2F',
      ),
    );
    expect(p).toEqual({
      kind: 'chilli',
      uamip: '10.1.0.1',
      uamport: 3990,
      challenge: 'abc123',
      userurl: 'http://example.com/',
    });
  });

  it('falls back to port 3990 when the port is missing or bad', () => {
    expect(
      readNasParams(new URLSearchParams('uamip=10.1.0.1&challenge=x&uamport=99999')),
    ).toMatchObject({ uamport: 3990 });
    expect(readNasParams(new URLSearchParams('uamip=10.1.0.1&challenge=x'))).toMatchObject({
      uamport: 3990,
    });
  });

  it('reads a MikroTik redirect', () => {
    const p = readNasParams(
      new URLSearchParams(
        'link-login-only=http%3A%2F%2F10.5.50.1%2Flogin&dst=http%3A%2F%2Fexample.com%2F',
      ),
    );
    expect(p).toEqual({
      kind: 'mikrotik',
      linkLoginOnly: 'http://10.5.50.1/login',
      dst: 'http://example.com/',
    });
  });

  it('returns null without router params', () => {
    expect(readNasParams(new URLSearchParams('payment=ok'))).toBeNull();
    expect(readNasParams(new URLSearchParams('uamip=10.1.0.1'))).toBeNull();
  });

  it('builds the login request in the backend shape', () => {
    expect(
      loginBody({
        kind: 'chilli',
        uamip: '10.1.0.1',
        uamport: 3990,
        challenge: 'c',
        userurl: null,
      }),
    ).toEqual({ kind: 'chilli', uamip: '10.1.0.1', uamport: 3990, challenge: 'c', userurl: null });
    expect(loginBody({ kind: 'mikrotik', linkLoginOnly: 'http://r/login', dst: null })).toEqual({
      kind: 'mikrotik',
      link_login_only: 'http://r/login',
      dst: null,
    });
  });
});

describe('captive page: NAS host guard (L6-1)', () => {
  afterEach(() => window.localStorage.clear());

  it('refuses a router link that points to the internet', () => {
    expect(
      readNasParams(new URLSearchParams('link-login-only=https%3A%2F%2Fevil.example%2Fx')),
    ).toBeNull();
    expect(readNasParams(new URLSearchParams('link-login-only=http%3A%2F%2F8.8.8.8%2Flogin'))).toBeNull();
    expect(readNasParams(new URLSearchParams('uamip=8.8.8.8&challenge=x'))).toBeNull();
  });

  it('accepts LAN and local-name routers', () => {
    expect(isLocalNasHost('10.5.50.1')).toBe(true);
    expect(isLocalNasHost('192.168.88.1')).toBe(true);
    expect(isLocalNasHost('hotspot.lan')).toBe(true);
    expect(isLocalNasHost('172.32.0.1')).toBe(false);
    expect(isLocalNasHost('evil.com')).toBe(false);
  });

  it('drops a poisoned value that is already stored', () => {
    window.localStorage.setItem(
      'guest-wifi:nas:ABC',
      JSON.stringify({ kind: 'mikrotik', linkLoginOnly: 'https://evil.example/x', dst: null }),
    );
    expect(nasMemory.load('ABC')).toBeNull();
  });
});

describe('captive page: storage', () => {
  afterEach(() => window.localStorage.clear());

  it('keeps router params across the bKash trip, per spot', () => {
    nasMemory.save('ABC', { kind: 'mikrotik', linkLoginOnly: 'http://r/login', dst: null });
    expect(nasMemory.load('ABC')).toEqual({
      kind: 'mikrotik',
      linkLoginOnly: 'http://r/login',
      dst: null,
    });
    expect(nasMemory.load('OTHER')).toBeNull();
  });

  it('ignores junk in storage', () => {
    window.localStorage.setItem('guest-wifi:nas:ABC', '{not json');
    expect(nasMemory.load('ABC')).toBeNull();
    window.localStorage.setItem('guest-wifi:nas:ABC', '{"kind":"other"}');
    expect(nasMemory.load('ABC')).toBeNull();
  });

  it('stores the guest token per spot', () => {
    guestToken.set('ABC', 't1');
    expect(guestToken.get('ABC')).toBe('t1');
    expect(guestToken.get('XYZ')).toBeNull();
    guestToken.clear('ABC');
    expect(guestToken.get('ABC')).toBeNull();
  });
});

describe('captive page: input helpers', () => {
  it('cleans Bangladeshi mobile numbers', () => {
    expect(cleanPhone('01712345678')).toBe('01712345678');
    expect(cleanPhone('+880 1712-345678')).toBe('01712345678');
    expect(cleanPhone('8801712345678')).toBe('01712345678');
    expect(cleanPhone('0171234567')).toBeNull();
    expect(cleanPhone('01212345678')).toBeNull();
  });

  it('shows a countdown clock', () => {
    expect(clock(125)).toBe('2:05');
    expect(clock(3725)).toBe('1:02:05');
    expect(clock(-5)).toBe('0:00');
  });
});

describe('owner page: sharing form', () => {
  const ok = {
    sharingEnabled: true,
    scheduleEnabled: false,
    scheduleFrom: '',
    scheduleTo: '',
    maxGuests: '10',
  };

  it('accepts good values and drops times when the schedule is off', () => {
    expect(sharingError(ok)).toBeNull();
    expect(sharingBody(ok)).toEqual({
      sharing_enabled: true,
      schedule_enabled: false,
      schedule_from: null,
      schedule_to: null,
      max_guests: 10,
    });
  });

  it('limits guests to 1–50 and needs times with a schedule', () => {
    expect(sharingError({ ...ok, maxGuests: '51' })).toBe('Enter 1 to 50 guests');
    expect(sharingError({ ...ok, maxGuests: '0' })).toBe('Enter 1 to 50 guests');
    expect(
      sharingError({ ...ok, scheduleEnabled: true, scheduleFrom: '8', scheduleTo: '22:00' }),
    ).toBe('Enter times like 08:00');
    const timed = { ...ok, scheduleEnabled: true, scheduleFrom: '08:00', scheduleTo: '22:00' };
    expect(sharingError(timed)).toBeNull();
    expect(sharingBody(timed)).toMatchObject({ schedule_from: '08:00', schedule_to: '22:00' });
  });
});

describe('owner page: payout form', () => {
  it('checks the amount against the minimum and the balance', () => {
    const v = { amount: '500', method: 'bill_credit' as const, account: '' };
    expect(payoutError(v, 60000, 50000)).toBeNull();
    expect(payoutError({ ...v, amount: '400' }, 60000, 50000)).toBe('Below the smallest payout');
    expect(payoutError({ ...v, amount: '700' }, 60000, 50000)).toBe('More than your balance');
    expect(payoutError({ ...v, amount: 'abc' }, 60000, 50000)).toBe('Enter an amount like 500');
  });

  it('needs a bKash number for bKash and sends it only then', () => {
    const v = { amount: '500', method: 'bkash' as const, account: '' };
    expect(payoutError(v, 60000, 50000)).toBe('Enter your bKash number');
    expect(payoutError({ ...v, account: '01712345678' }, 60000, 50000)).toBeNull();
    expect(payoutBody({ ...v, account: ' 01712345678 ' })).toEqual({
      amount_cents: 50000,
      method: 'bkash',
      account: '01712345678',
    });
    expect(payoutBody({ amount: '500', method: 'bill_credit', account: '0171' })).toMatchObject({
      account: null,
    });
  });
});
