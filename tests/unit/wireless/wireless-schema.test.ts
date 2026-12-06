import { describe, expect, it } from 'vitest';
import {
  apSchema,
  siteSchema,
  ssidSchema,
  type SsidFormValues,
} from '@/features/admin/wireless/schemas/wireless.schema';
import { apBody, siteBody, ssidBody } from '@/features/admin/wireless/hooks/useWireless';
import { hhmm, signalTone, ssidState, type Ssid } from '@/features/admin/wireless/types';

const ssidForm: SsidFormValues = {
  siteId: '3',
  ssid: 'Cafe Guest',
  security: 'open',
  passphrase: '',
  band: 'both',
  vlanId: '20',
  isGuest: true,
  hidden: false,
  clientIsolation: true,
  maxClients: '',
  rateLimit: '2M/5M',
  scheduleEnabled: true,
  scheduleDays: ['mon', 'fri'],
  scheduleFrom: '08:00',
  scheduleTo: '22:30',
  enabled: true,
};

describe('wireless site schema + body', () => {
  const site = {
    name: 'Banani office',
    controllerRouterId: '7',
    controllerKind: 'capsman_v7' as const,
    address: '',
    latitude: '23.79',
    longitude: '90.40',
    alertPhone: '',
    status: 'active' as const,
  };

  it('accepts a valid site and maps it to the API body', () => {
    expect(siteSchema.safeParse(site).success).toBe(true);
    expect(siteBody(site)).toEqual({
      name: 'Banani office',
      controller_router_id: 7,
      controller_kind: 'capsman_v7',
      address: null,
      latitude: 23.79,
      longitude: 90.4,
      alert_phone: null,
      status: 'active',
    });
  });

  it('rejects an out-of-range coordinate', () => {
    expect(siteSchema.safeParse({ ...site, latitude: '123' }).success).toBe(false);
  });

  it('sends no controller when none is picked', () => {
    expect(siteBody({ ...site, controllerRouterId: '' }).controller_router_id).toBeNull();
  });
});

describe('wireless AP schema', () => {
  const ap = {
    siteId: '1',
    name: 'Lobby',
    macAddress: '48-a9-8a-00-00-01',
    environment: 'indoor' as const,
    latitude: '',
    longitude: '',
    notes: '',
  };

  it('accepts dashed MACs', () => {
    expect(apSchema.safeParse(ap).success).toBe(true);
    expect(apBody(ap).site_id).toBe(1);
  });

  it('rejects a short MAC', () => {
    expect(apSchema.safeParse({ ...ap, macAddress: '48:a9:8a' }).success).toBe(false);
  });
});

describe('wireless SSID schema + body', () => {
  it('accepts an open guest SSID with a schedule', () => {
    expect(ssidSchema(false, false).safeParse(ssidForm).success).toBe(true);
  });

  it('needs a passphrase for a new secured SSID but not when one is stored', () => {
    const secured = { ...ssidForm, security: 'wpa2' as const };
    expect(ssidSchema(false, false).safeParse(secured).success).toBe(false);
    expect(ssidSchema(true, true).safeParse(secured).success).toBe(true);
    expect(ssidSchema(false, false).safeParse({ ...secured, passphrase: 'short' }).success).toBe(
      false,
    );
    expect(
      ssidSchema(false, false).safeParse({ ...secured, passphrase: 'longenough' }).success,
    ).toBe(true);
  });

  it('rejects a schedule whose start equals its end', () => {
    expect(ssidSchema(false, false).safeParse({ ...ssidForm, scheduleTo: '08:00' }).success).toBe(
      false,
    );
  });

  it('rejects decimal rate limits', () => {
    expect(ssidSchema(false, false).safeParse({ ...ssidForm, rateLimit: '2.5M/5M' }).success).toBe(
      false,
    );
  });

  it('maps to the API body and drops the passphrase for open networks', () => {
    const body = ssidBody({ ...ssidForm, passphrase: 'ignored' });
    expect(body.passphrase).toBeUndefined();
    expect(body.schedule_days).toBe('mon,fri');
    expect(body.vlan_id).toBe(20);
    expect(body.max_clients).toBeNull();
  });

  it('omits schedule times when the schedule is off', () => {
    const body = ssidBody({ ...ssidForm, scheduleEnabled: false });
    expect(body.schedule_from).toBeNull();
    expect(body.schedule_to).toBeNull();
  });
});

describe('wireless helpers', () => {
  it('buckets signal strength', () => {
    expect(signalTone(-60)).toBe('success');
    expect(signalTone(-70)).toBe('warning');
    expect(signalTone(-80)).toBe('danger');
    expect(signalTone(null)).toBe('neutral');
  });

  it('reads SSID live state', () => {
    const s = { liveEnabled: null } as Ssid;
    expect(ssidState(s)).toBe('pending');
    expect(ssidState({ ...s, liveEnabled: true })).toBe('live');
    expect(ssidState({ ...s, liveEnabled: false })).toBe('off');
  });

  it('trims seconds off times', () => {
    expect(hhmm('08:00:00')).toBe('08:00');
    expect(hhmm(null)).toBe('');
  });
});
