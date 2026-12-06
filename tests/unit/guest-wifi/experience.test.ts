import { describe, expect, it } from 'vitest';
import {
  adSecondsLeft,
  brandStyles,
  mergeBranding,
  nidDigits,
  nidMatchesDob,
  normalizeHex,
  parseDevices,
  pushDevice,
  ratingText,
  readableText,
  safeHttpUrl,
  validFullName,
  type Branding,
} from '@/features/marketing/guest-wifi/experience/branding';
import {
  adBody,
  adSchema,
  adToForm,
  backgroundIssue,
  experienceBody,
  experienceSchema,
  experienceToForm,
  formToBranding,
  spotBrandingBody,
  spotBrandingSchema,
  spotBrandingToForm,
} from '@/features/admin/guest-experience/schemas';
import {
  campaignLive,
  completionRate,
  identityTone,
} from '@/features/admin/guest-experience/types';

const base: Branding = {
  logoUrl: 'https://cdn.example.com/logo.png',
  primaryColor: '#0f766e',
  backgroundStyle: 'dark',
  backgroundValue: null,
  welcomeText: 'Hello',
  termsText: 'Terms',
};

describe('branding helpers', () => {
  it('normalises hex colours like the backend', () => {
    expect(normalizeHex('#0F766E')).toBe('#0f766e');
    expect(normalizeHex(' #abc ')).toBe('#aabbcc');
    expect(normalizeHex('0f766e')).toBeNull();
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
    expect(normalizeHex(null)).toBeNull();
  });

  it('picks readable text on a colour', () => {
    expect(readableText('#ffffff')).toBe('#0f172a');
    expect(readableText('#facc15')).toBe('#0f172a');
    expect(readableText('#0f172a')).toBe('#ffffff');
    expect(readableText('#0f766e')).toBe('#ffffff');
  });

  it('allows only http(s) links', () => {
    expect(safeHttpUrl('https://x.com/a.png')).toBe('https://x.com/a.png');
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://x.com/a.png")')).toBeNull();
    expect(safeHttpUrl('')).toBeNull();
  });

  it('builds page styles per background', () => {
    const dark = brandStyles(base);
    expect((dark.shell as Record<string, string>)['--gw-primary']).toBe('#0f766e');
    expect((dark.shell as Record<string, string>)['--gw-primary-fg']).toBe('#ffffff');
    expect(dark.shell.background).toBeUndefined();

    const light = brandStyles({ ...base, backgroundStyle: 'light' });
    expect(light.card.backgroundColor).toBeDefined();

    const brightSolid = brandStyles({
      ...base,
      backgroundStyle: 'solid',
      backgroundValue: '#ffffff',
    });
    expect(brightSolid.shell.background).toBe('#ffffff');
    expect(brightSolid.card.backgroundColor).toBeDefined();

    const gradient = brandStyles({
      ...base,
      backgroundStyle: 'gradient',
      backgroundValue: '#111827',
    });
    expect(String(gradient.shell.background)).toContain('#0f766e, #111827');

    const image = brandStyles({
      ...base,
      backgroundStyle: 'image',
      backgroundValue: 'https://cdn.example.com/bg.jpg',
    });
    expect(String(image.shell.backgroundImage)).toContain('url("https://cdn.example.com/bg.jpg")');

    const evil = brandStyles({ ...base, backgroundStyle: 'image', backgroundValue: 'x");}' });
    expect(evil.shell.backgroundImage).toBeUndefined();
    expect(brandStyles(null)).toEqual({ shell: {}, card: {} });
  });

  it('merges a spot override field by field', () => {
    expect(mergeBranding(base, null)).toEqual(base);
    const m = mergeBranding(base, {
      primaryColor: '#222222',
      backgroundStyle: 'solid',
      backgroundValue: '#333333',
      welcomeText: null,
    });
    expect(m.primaryColor).toBe('#222222');
    expect(m.logoUrl).toBe(base.logoUrl);
    expect(m.backgroundStyle).toBe('solid');
    expect(m.backgroundValue).toBe('#333333');
    expect(m.welcomeText).toBe('Hello');
    const inherit = mergeBranding(base, { backgroundStyle: '', backgroundValue: '#999999' });
    expect(inherit.backgroundStyle).toBe('dark');
    expect(inherit.backgroundValue).toBeNull();
  });
});

describe('identity helpers', () => {
  it('accepts 10, 13 and 17 digit NIDs', () => {
    expect(nidDigits('123 456 7890')).toBe('1234567890');
    expect(nidDigits('1234567890123')).toBe('1234567890123');
    expect(nidDigits('19901234567890123')).toBe('19901234567890123');
    expect(nidDigits('12345678901')).toBeNull();
    expect(nidDigits('12345abc90')).toBeNull();
  });

  it('checks the birth year of 17-digit NIDs', () => {
    expect(nidMatchesDob('19901234567890123', '1990-05-01')).toBe(true);
    expect(nidMatchesDob('19911234567890123', '1990-05-01')).toBe(false);
    expect(nidMatchesDob('1234567890', '1990-05-01')).toBe(true);
  });

  it('accepts names in any script', () => {
    expect(validFullName('Rahim Uddin')).toBe(true);
    expect(validFullName('মোঃ রহিম')).toBe(true);
    expect(validFullName('Ab')).toBe(false);
    expect(validFullName('R2D2 Unit')).toBe(false);
    expect(validFullName('<script>')).toBe(false);
  });
});

describe('ads, ratings and devices', () => {
  it('counts down the watch time', () => {
    expect(adSecondsLeft(0, 0, 15)).toBe(15);
    expect(adSecondsLeft(0, 4_100, 15)).toBe(11);
    expect(adSecondsLeft(0, 20_000, 15)).toBe(0);
  });

  it('formats ratings', () => {
    expect(ratingText(4.26)).toBe('4.3');
    expect(ratingText(null)).toBe('–');
    expect(completionRate(0, 0)).toBe('–');
    expect(completionRate(8, 6)).toBe('75%');
  });

  it('keeps the newest remembered devices without duplicates', () => {
    let list = pushDevice([], { token: 'a', id: 1 });
    list = pushDevice(list, { token: 'b', id: 2 });
    list = pushDevice(list, { token: 'a', id: 3 });
    expect(list).toEqual([
      { token: 'a', id: 3 },
      { token: 'b', id: 2 },
    ]);
    const many = [1, 2, 3, 4, 5, 6].reduce(
      (acc, n) => pushDevice(acc, { token: `t${n}`, id: n }),
      [] as { token: string; id: number }[],
    );
    expect(many).toHaveLength(5);
    expect(many[0].id).toBe(6);
    expect(parseDevices('[{"token":"x","id":1},{"bad":true},5]')).toEqual([{ token: 'x', id: 1 }]);
    expect(parseDevices('not json')).toEqual([]);
    expect(parseDevices(null)).toEqual([]);
  });

  it('knows when a campaign runs', () => {
    const a = { active: true, startsOn: '2026-12-01', endsOn: '2026-12-31' };
    expect(campaignLive(a, '2026-12-06')).toBe(true);
    expect(campaignLive(a, '2027-01-01')).toBe(false);
    expect(campaignLive({ ...a, active: false }, '2026-12-06')).toBe(false);
    expect(campaignLive({ active: true, startsOn: null, endsOn: null }, '2026-12-06')).toBe(true);
    expect(identityTone('verified')).toBe('success');
    expect(identityTone('rejected')).toBe('danger');
    expect(identityTone('none')).toBe('neutral');
  });
});

describe('admin schemas', () => {
  it('validates the experience form and builds the body', () => {
    const v = experienceToForm(undefined);
    expect(experienceSchema.safeParse(v).success).toBe(true);
    expect(experienceSchema.safeParse({ ...v, primaryColor: 'teal' }).success).toBe(false);
    expect(experienceSchema.safeParse({ ...v, rememberDays: '0' }).success).toBe(false);
    expect(
      experienceSchema.safeParse({ ...v, backgroundStyle: 'solid', backgroundValue: '' }).success,
    ).toBe(false);
    expect(
      experienceSchema.safeParse({ ...v, backgroundStyle: 'image', backgroundValue: 'ftp://x' })
        .success,
    ).toBe(false);
    const body = experienceBody({
      ...v,
      identityMode: 'phone_and_nid',
      primaryColor: '#ABC',
      welcomeText: '  Hi  ',
      logoUrl: '',
    });
    expect(body).toMatchObject({
      identity_mode: 'phone_and_nid',
      remember_days: 90,
      primary_color: '#aabbcc',
      welcome_text: 'Hi',
      logo_url: null,
      background_style: 'dark',
    });
    expect(backgroundIssue('dark', '')).toBeNull();
    expect(backgroundIssue('gradient', '#111')).toBeNull();
    expect(formToBranding({ ...v, primaryColor: '#FFF' }).primaryColor).toBe('#ffffff');
  });

  it('lets a spot inherit the tenant background', () => {
    const v = spotBrandingToForm(null);
    expect(spotBrandingSchema.safeParse(v).success).toBe(true);
    expect(spotBrandingBody({ ...v, backgroundValue: '#123456' })).toMatchObject({
      background_style: null,
      background_value: null,
    });
    expect(
      spotBrandingBody({ ...v, backgroundStyle: 'solid', backgroundValue: '#123456' }),
    ).toMatchObject({ background_style: 'solid', background_value: '#123456' });
  });

  it('validates ad campaigns', () => {
    const v = { ...adToForm(null), title: 'Tea', mediaUrl: 'https://x.com/a.jpg' };
    expect(adSchema.safeParse(v).success).toBe(true);
    expect(adSchema.safeParse({ ...v, watchSeconds: '3' }).success).toBe(false);
    expect(adSchema.safeParse({ ...v, mediaUrl: 'javascript:1' }).success).toBe(false);
    expect(adSchema.safeParse({ ...v, allSpots: false, spotIds: [] }).success).toBe(false);
    expect(adSchema.safeParse({ ...v, startsOn: '2026-12-10', endsOn: '2026-12-01' }).success).toBe(
      false,
    );
    expect(adBody({ ...v, allSpots: true, spotIds: [4] })).toMatchObject({
      title: 'Tea',
      watch_seconds: 15,
      free_minutes: 10,
      daily_cap: 1,
      spot_ids: [],
      click_url: null,
      starts_on: null,
    });
    expect(adBody({ ...v, allSpots: false, spotIds: [4, 7] }).spot_ids).toEqual([4, 7]);
  });
});
