import { describe, expect, it } from 'vitest';
import {
  fieldErrors,
  fromCents,
  planSchema,
  settingsSchema,
  spotSchema,
  toCents,
  voucherCount,
} from '@/features/admin/guest-wifi/schemas/guest.schema';
import { planBody, settingsBody, spotBody } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { spotToForm } from '@/features/admin/guest-wifi/components/SpotFormDialog';
import { planToForm } from '@/features/admin/guest-wifi/components/PlanFormDialog';
import {
  dataCap,
  duration,
  hhmm,
  purchaseTone,
  speed,
  spotTone,
  taka,
} from '@/features/admin/guest-wifi/types';

describe('money', () => {
  it('turns taka text into paisa and back', () => {
    expect(toCents('20')).toBe(2000);
    expect(toCents('19.5')).toBe(1950);
    expect(toCents('19.05')).toBe(1905);
    expect(fromCents(2000)).toBe('20');
    expect(fromCents(1950)).toBe('19.50');
  });

  it('formats paisa as taka', () => {
    expect(taka(150000)).toBe('৳1,500');
    expect(taka(1950)).toBe('৳19.5');
    expect(taka(0)).toBe('৳0');
  });
});

describe('display helpers', () => {
  it('describes durations', () => {
    expect(duration(45)).toBe('45 min');
    expect(duration(90)).toBe('1 h 30 min');
    expect(duration(1440)).toBe('1 day');
    expect(duration(2880 + 60)).toBe('2 days 1 h');
    expect(duration(0)).toBe('—');
  });

  it('describes speeds and data caps', () => {
    expect(speed(5120)).toBe('5 Mbps');
    expect(speed(512)).toBe('512 kbps');
    expect(speed(null)).toBe('—');
    expect(dataCap(2048)).toBe('2 GB');
    expect(dataCap(500)).toBe('500 MB');
    expect(dataCap(null)).toBeNull();
  });

  it('picks badge tones', () => {
    expect(spotTone('active')).toBe('success');
    expect(spotTone('offline')).toBe('danger');
    expect(spotTone('pending')).toBe('warning');
    expect(spotTone('disabled')).toBe('neutral');
    expect(purchaseTone('active')).toBe('success');
    expect(purchaseTone('paid')).toBe('success');
    expect(purchaseTone('requested')).toBe('warning');
    expect(purchaseTone('unused')).toBe('info');
    expect(purchaseTone('void')).toBe('danger');
    expect(purchaseTone('expired')).toBe('neutral');
  });

  it('cuts seconds off times', () => {
    expect(hhmm('08:30:00')).toBe('08:30');
    expect(hhmm(null)).toBe('');
  });
});

describe('settings form', () => {
  const ok = {
    enabled: true,
    ownerSharePercent: '40',
    trialMinutes: '10',
    minPayout: '500',
    publicSsid: 'ISP Free WiFi',
    portalTitle: '',
  };

  it('accepts good values and builds the request', () => {
    const parsed = settingsSchema.parse(ok);
    expect(settingsBody(parsed)).toEqual({
      enabled: true,
      owner_share_percent: 40,
      trial_minutes: 10,
      min_payout_cents: 50000,
      public_ssid: 'ISP Free WiFi',
      portal_title: null,
    });
  });

  it('rejects a share over 100, a long SSID and a bad amount', () => {
    const r = settingsSchema.safeParse({
      ...ok,
      ownerSharePercent: '120',
      publicSsid: 'x'.repeat(33),
      minPayout: 'abc',
    });
    expect(r.success).toBe(false);
    expect(Object.keys(fieldErrors(r.error)).sort()).toEqual([
      'minPayout',
      'ownerSharePercent',
      'publicSsid',
    ]);
  });
});

describe('spot form', () => {
  const blank = spotToForm(null);

  it('has sensible defaults for a new spot', () => {
    expect(blank.deviceKind).toBe('openwrt');
    expect(blank.maxGuests).toBe('10');
    expect(blank.sharingEnabled).toBe(true);
    expect(blank.disabled).toBe(false);
  });

  it('needs times only when the schedule is on', () => {
    const values = { ...blank, name: 'Shop', scheduleFrom: 'bad', scheduleTo: 'bad' };
    expect(spotSchema.safeParse(values).success).toBe(true);
    const r = spotSchema.safeParse({ ...values, scheduleEnabled: true });
    expect(r.success).toBe(false);
    expect(Object.keys(fieldErrors(r.error)).sort()).toEqual(['scheduleFrom', 'scheduleTo']);
  });

  it('builds the request with nulls for empty optional fields', () => {
    const parsed = spotSchema.parse({ ...blank, name: ' Tea stall ', ownerCustomerId: '42' });
    expect(spotBody(parsed)).toMatchObject({
      name: 'Tea stall',
      owner_customer_id: 42,
      nas_id: null,
      schedule_from: null,
      schedule_to: null,
      owner_share_percent: null,
      latitude: null,
      status: 'active',
    });
  });

  it('sends status disabled when switched off', () => {
    const parsed = spotSchema.parse({ ...blank, name: 'X', disabled: true });
    expect(spotBody(parsed).status).toBe('disabled');
  });
});

describe('plan form', () => {
  it('builds the request', () => {
    const parsed = planSchema.parse({
      ...planToForm(null),
      name: '1 hour',
      price: '10',
      durationMinutes: '60',
    });
    expect(planBody(parsed)).toEqual({
      name: '1 hour',
      duration_minutes: 60,
      data_limit_mb: null,
      price_cents: 1000,
      down_kbps: null,
      up_kbps: null,
      active: true,
      sort_order: 0,
    });
  });

  it('rejects too-slow speed and an empty name', () => {
    const r = planSchema.safeParse({ ...planToForm(null), name: '', downKbps: '10' });
    expect(r.success).toBe(false);
    expect(Object.keys(fieldErrors(r.error)).sort()).toEqual(['downKbps', 'name']);
  });

  it('round-trips an existing plan', () => {
    const form = planToForm({
      id: 3,
      name: 'Day',
      durationMinutes: 1440,
      dataLimitMb: 2048,
      priceCents: 3050,
      downKbps: 4096,
      upKbps: null,
      active: false,
      sortOrder: 2,
    });
    expect(form).toMatchObject({
      price: '30.50',
      dataLimitMb: '2048',
      upKbps: '',
      active: false,
      sortOrder: '2',
    });
  });
});

describe('voucher count', () => {
  it('accepts 1 to 500 only', () => {
    expect(voucherCount('20')).toBe(20);
    expect(voucherCount(' 500 ')).toBe(500);
    expect(voucherCount('0')).toBeNull();
    expect(voucherCount('501')).toBeNull();
    expect(voucherCount('5.5')).toBeNull();
    expect(voucherCount('')).toBeNull();
  });
});
