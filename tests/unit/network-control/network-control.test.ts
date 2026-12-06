import { describe, expect, it } from 'vitest';
import {
  cleanMac,
  coversHour,
  deviceTone,
  domainList,
  fmtUtc,
  mbps,
  rolloutProgress,
  rolloutTone,
  weekGrid,
  type FirmwareImage,
  type InventoryRow,
  type SpeedWindow,
} from '@/features/admin/network-control/types';
import {
  deviceSchema,
  imageSchema,
  profileSchema,
  rolloutSchema,
  windowSchema,
} from '@/features/admin/network-control/schemas/network-control.schema';
import {
  imageBody,
  profileBody,
  rolloutBody,
  windowBody,
} from '@/features/admin/network-control/hooks/useNetworkControl';
import { eligible, emptyRollout } from '@/features/admin/network-control/components/RolloutFormDialog';
import { ALL, windowToForm } from '@/features/admin/network-control/components/WindowFormDialog';
import { profileToForm } from '@/features/admin/network-control/components/ProfileFormDialog';
import { imageToForm } from '@/features/admin/network-control/components/ImageFormDialog';
import { deviceBody } from '@/features/customer/network-control/hooks/useParental';
import { deviceToForm, schoolNight } from '@/features/customer/network-control/components/DeviceDialog';

const win = (over: Partial<SpeedWindow>): SpeedWindow => ({
  id: 1,
  spotId: null,
  spotName: null,
  label: null,
  days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  dayMask: 127,
  from: '00:00',
  to: '06:00',
  downKbps: 20480,
  upKbps: 10240,
  enabled: true,
  ...over,
});

describe('weekly windows', () => {
  it('covers hours inside the window only', () => {
    const w = win({});
    expect(coversHour(w, 0, 0)).toBe(true);
    expect(coversHour(w, 0, 5)).toBe(true);
    expect(coversHour(w, 0, 6)).toBe(false);
  });

  it('runs past midnight into the next day', () => {
    const w = win({ days: ['mon'], from: '22:00', to: '02:00' });
    expect(coversHour(w, 0, 23)).toBe(true);
    expect(coversHour(w, 1, 1)).toBe(true);
    expect(coversHour(w, 1, 23)).toBe(false);
    // Sunday night wraps to Monday morning.
    const sun = win({ days: ['sun'], from: '23:00', to: '01:00' });
    expect(coversHour(sun, 0, 0)).toBe(true);
  });

  it('treats equal start and end as the whole day', () => {
    expect(coversHour(win({ days: ['wed'], from: '05:00', to: '05:00' }), 2, 14)).toBe(true);
    expect(coversHour(win({ days: ['wed'], from: '05:00', to: '05:00' }), 3, 14)).toBe(false);
  });

  it('paints spot windows over tenant defaults and skips disabled ones', () => {
    const grid = weekGrid([
      win({ id: 1 }),
      win({ id: 2, spotId: 7, from: '02:00', to: '03:00' }),
      win({ id: 3, enabled: false, from: '12:00', to: '13:00' }),
    ]);
    expect(grid).toHaveLength(7);
    expect(grid[0]).toHaveLength(24);
    expect(grid[0][1]?.id).toBe(1);
    expect(grid[0][2]?.id).toBe(2);
    expect(grid[0][12]).toBeNull();
  });

  it('formats speeds', () => {
    expect(mbps(512)).toBe('512 kbps');
    expect(mbps(10240)).toBe('10 Mbps');
    expect(mbps(1536)).toBe('1.5 Mbps');
  });
});

describe('rollout helpers', () => {
  it('computes progress shares', () => {
    expect(rolloutProgress({ total: 0, success: 0, failed: 0, skipped: 0, cancelled: 0 })).toEqual({ done: 0, ok: 0, bad: 0 });
    expect(rolloutProgress({ total: 4, success: 2, failed: 1, skipped: 0, cancelled: 0 })).toEqual({ done: 75, ok: 50, bad: 25 });
  });

  it('maps statuses to tones', () => {
    expect(rolloutTone('running')).toBe('info');
    expect(rolloutTone('paused')).toBe('warning');
    expect(rolloutTone('completed')).toBe('success');
    expect(deviceTone('failed')).toBe('danger');
    expect(deviceTone('downloading')).toBe('info');
    expect(deviceTone('skipped')).toBe('warning');
  });

  it('reads backend UTC times', () => {
    expect(fmtUtc(null)).toBe('—');
    expect(fmtUtc('2026-12-07T00:00:00')).toBe(fmtUtc('2026-12-07T00:00:00Z'));
  });

  it('targets routers of the same vendor and model that need the upgrade', () => {
    const image = { vendor: 'openwrt', model: 'TPLink,Archer-C6-v3', version: '23.05.3' } as FirmwareImage;
    const row = (spotId: number, over: Partial<InventoryRow>): InventoryRow => ({
      spotId,
      spotName: `r${spotId}`,
      code: 'X',
      deviceKind: 'openwrt',
      status: 'active',
      model: 'tplink,archer-c6-v3',
      firmwareVersion: '23.05.2',
      lastSeenAt: null,
      ...over,
    });
    const out = eligible(image, [
      row(1, {}),
      row(2, { firmwareVersion: '23.05.3' }),
      row(3, { deviceKind: 'mikrotik' }),
      row(4, { model: 'other' }),
    ]);
    expect(out.map((r) => r.spotId)).toEqual([1]);
    expect(eligible(undefined, [row(1, {})])).toEqual([]);
  });
});

describe('domain and MAC cleaning', () => {
  it('cleans domain lists like the backend', () => {
    expect(domainList('b.com\nhttps://WWW.A.com/x, *.c.net bad b.com')).toEqual(['b.com', 'c.net', 'www.a.com']);
    expect(domainList('')).toEqual([]);
  });

  it('normalises MAC addresses', () => {
    expect(cleanMac('aa-bb-cc-dd-ee-ff')).toBe('AA:BB:CC:DD:EE:FF');
    expect(cleanMac('aabb.ccdd.eeff')).toBe('AA:BB:CC:DD:EE:FF');
    expect(cleanMac('aa:bb:cc')).toBeNull();
    expect(cleanMac('zz:bb:cc:dd:ee:ff')).toBeNull();
  });
});

describe('firmware forms', () => {
  it('validates an image and builds the request', () => {
    const v = { ...imageToForm(null), model: 'tplink,archer-c6-v3', version: '23.05.3', url: 'https://dl.example.com/fw.bin', sha256: 'A'.repeat(64), sizeBytes: '7340032' };
    const parsed = imageSchema.safeParse(v);
    expect(parsed.success).toBe(true);
    expect(imageBody(parsed.data!)).toMatchObject({ vendor: 'openwrt', sha256: 'a'.repeat(64), size_bytes: 7340032, release_notes: null });
    expect(imageSchema.safeParse({ ...v, url: 'ftp://x' }).success).toBe(false);
    expect(imageSchema.safeParse({ ...v, sha256: 'abc' }).success).toBe(false);
  });

  it('needs a start time unless it starts now', () => {
    const base = { ...emptyRollout(), imageId: '3', name: 'Archer' };
    expect(rolloutSchema.safeParse(base).success).toBe(true);
    const later = rolloutSchema.safeParse({ ...base, startNow: false, scheduledAt: '' });
    expect(later.success).toBe(false);
    expect(rolloutSchema.safeParse({ ...base, imageId: '' }).success).toBe(false);
  });

  it('sends percent batches and UTC schedules', () => {
    const body = rolloutBody({ ...emptyRollout(), imageId: '3', name: 'A', batchMode: 'percent', batchPercent: '10', startNow: false, scheduledAt: '2026-12-08T02:00', spotIds: [4] });
    expect(body.batch_percent).toBe(10);
    expect(body.spot_ids).toEqual([4]);
    expect(body.scheduled_at).toBe(new Date('2026-12-08T02:00').toISOString());
    const now = rolloutBody({ ...emptyRollout(), imageId: '3', name: 'A' });
    expect(now.batch_percent).toBeNull();
    expect(now.spot_ids).toBeNull();
    expect(now.scheduled_at).toBeNull();
  });
});

describe('speed window form', () => {
  it('prefills from a clicked hour', () => {
    const v = windowToForm(null, { spotId: '5', day: 'fri', hour: 23 });
    expect(v).toMatchObject({ spotId: '5', days: ['fri'], from: '23:00', to: '00:00' });
    expect(windowToForm(null).spotId).toBe(ALL);
  });

  it('validates and builds the request', () => {
    const v = windowToForm(null);
    expect(windowSchema.safeParse({ ...v, days: [] }).success).toBe(false);
    expect(windowSchema.safeParse({ ...v, downKbps: '10' }).success).toBe(false);
    expect(windowBody({ ...v, spotId: '' })).toMatchObject({ spot_id: null, from: '00:00', to: '06:00', down_kbps: 10240 });
    expect(windowBody({ ...v, spotId: '9', label: ' Night ' })).toMatchObject({ spot_id: 9, label: 'Night' });
  });
});

describe('DNS profile form', () => {
  it('needs server IPs for a custom provider', () => {
    const v = { ...profileToForm(null), name: 'Family' };
    expect(profileSchema.safeParse(v).success).toBe(true);
    expect(profileSchema.safeParse({ ...v, provider: 'custom', customDns: 'nope' }).success).toBe(false);
    expect(profileSchema.safeParse({ ...v, provider: 'custom', customDns: '9.9.9.9' }).success).toBe(true);
  });

  it('drops custom servers unless the provider is custom', () => {
    const v = { ...profileToForm(null), name: 'Family', customDns: '9.9.9.9', blocklist: ' ' };
    expect(profileBody(v)).toMatchObject({ custom_dns: null, blocklist: null, provider: 'cleanbrowsing' });
    expect(profileBody({ ...v, provider: 'custom' }).custom_dns).toBe('9.9.9.9');
  });
});

describe('parental control device form', () => {
  it('starts with a school-night off-time', () => {
    const v = deviceToForm(null);
    expect(v.rules).toEqual([schoolNight()]);
    expect(v.rules[0].days).toEqual(['sun', 'mon', 'tue', 'wed', 'thu']);
  });

  it('validates MAC and off-times', () => {
    const v = { ...deviceToForm(null), macAddress: 'aa-bb-cc-dd-ee-02', label: 'Tablet' };
    expect(deviceSchema.safeParse(v).success).toBe(true);
    expect(deviceSchema.safeParse({ ...v, macAddress: '12' }).success).toBe(false);
    expect(deviceSchema.safeParse({ ...v, rules: [{ ...schoolNight(), to: '22:00' }] }).success).toBe(false);
    expect(deviceSchema.safeParse({ ...v, rules: [{ ...schoolNight(), days: [] }] }).success).toBe(false);
  });

  it('sends a clean MAC', () => {
    const body = deviceBody({ ...deviceToForm(null), macAddress: 'aa-bb-cc-dd-ee-02', label: ' Tablet ', spotId: '' });
    expect(body).toMatchObject({ mac_address: 'AA:BB:CC:DD:EE:02', label: 'Tablet', spot_id: null });
    expect(body.rules[0]).toEqual({ days: ['sun', 'mon', 'tue', 'wed', 'thu'], from: '22:00', to: '07:00', enabled: true });
  });
});
