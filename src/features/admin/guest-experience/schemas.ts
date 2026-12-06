import { z } from 'zod';
import { normalizeHex, type Branding } from '@/features/marketing/guest-wifi/experience/branding';
import type { AdCampaign, ExperienceSettings, SpotBranding } from './types';

const url = /^https?:\/\/[^\s"'()\\]+$/i;
const optionalUrl = (msg: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || (url.test(v) && v.length <= 512), msg);
const optionalColor = z
  .string()
  .trim()
  .refine((v) => v === '' || normalizeHex(v) !== null, 'Enter a colour like #0f766e');
const whole = (min: number, max: number, msg: string) =>
  z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max, msg);
const date = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Enter a date like 2026-12-31');

const background = {
  backgroundStyle: z.enum(['dark', 'light', 'solid', 'gradient', 'image', '']),
  backgroundValue: z.string().trim(),
};

/** solid/gradient need a colour, image a link. Mirrors backend `valid_background`. */
export function backgroundIssue(style: string, value: string): string | null {
  if ((style === 'solid' || style === 'gradient') && normalizeHex(value) === null) {
    return 'Enter a colour like #0f766e';
  }
  if (style === 'image' && !url.test(value.trim())) return 'Enter an http(s) image link';
  return null;
}

/** Mirrors backend ExperienceRequest. */
export const experienceSchema = z
  .object({
    identityMode: z.enum(['phone_only', 'phone_and_nid', 'phone_and_name']),
    rememberDays: whole(1, 365, 'Enter 1 to 365 days'),
    adsEnabled: z.boolean(),
    reviewsEnabled: z.boolean(),
    logoUrl: optionalUrl('Enter an http(s) image link'),
    primaryColor: optionalColor,
    ...background,
    welcomeText: z.string().trim().max(500, 'Keep it under 500 characters'),
    termsText: z.string().trim().max(5000, 'Keep it under 5000 characters'),
  })
  .superRefine((v, ctx) => {
    const issue = backgroundIssue(v.backgroundStyle, v.backgroundValue);
    if (issue) ctx.addIssue({ code: 'custom', path: ['backgroundValue'], message: issue });
  });
export type ExperienceFormValues = z.infer<typeof experienceSchema>;

/** Mirrors backend SpotBrandingRequest; empty = use the tenant value. */
export const spotBrandingSchema = z
  .object({
    logoUrl: optionalUrl('Enter an http(s) image link'),
    primaryColor: optionalColor,
    ...background,
    welcomeText: z.string().trim().max(500, 'Keep it under 500 characters'),
    termsText: z.string().trim().max(5000, 'Keep it under 5000 characters'),
  })
  .superRefine((v, ctx) => {
    const issue = backgroundIssue(v.backgroundStyle, v.backgroundValue);
    if (issue) ctx.addIssue({ code: 'custom', path: ['backgroundValue'], message: issue });
  });
export type SpotBrandingFormValues = z.infer<typeof spotBrandingSchema>;

/** Mirrors backend AdRequest. */
export const adSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title').max(128, 'Keep it under 128 characters'),
    mediaKind: z.enum(['image', 'video']),
    mediaUrl: z
      .string()
      .trim()
      .refine((v) => url.test(v) && v.length <= 512, 'Enter an http(s) image link'),
    clickUrl: optionalUrl('Enter an http(s) link'),
    watchSeconds: whole(5, 120, 'Enter 5 to 120 seconds'),
    freeMinutes: whole(1, 240, 'Enter 1 to 240 minutes'),
    dailyCap: whole(1, 20, 'Enter 1 to 20 per day'),
    startsOn: date,
    endsOn: date,
    allSpots: z.boolean(),
    spotIds: z.array(z.number()),
    priority: whole(0, 100, 'Enter 0 to 100'),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.allSpots && v.spotIds.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['spotIds'], message: 'Pick at least one spot' });
    }
    if (v.startsOn && v.endsOn && v.endsOn < v.startsOn) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsOn'],
        message: 'The end date is before the start date',
      });
    }
  });
export type AdFormValues = z.infer<typeof adSchema>;

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

export function experienceToForm(s: ExperienceSettings | undefined): ExperienceFormValues {
  return {
    identityMode: s?.identityMode ?? 'phone_only',
    rememberDays: String(s?.rememberDays ?? 90),
    adsEnabled: s?.adsEnabled ?? false,
    reviewsEnabled: s?.reviewsEnabled ?? true,
    logoUrl: s?.logoUrl ?? '',
    primaryColor: s?.primaryColor ?? '',
    backgroundStyle: s?.backgroundStyle ?? 'dark',
    backgroundValue: s?.backgroundValue ?? '',
    welcomeText: s?.welcomeText ?? '',
    termsText: s?.termsText ?? '',
  };
}

export function experienceBody(v: ExperienceFormValues) {
  return {
    identity_mode: v.identityMode,
    remember_days: Number(v.rememberDays),
    ads_enabled: v.adsEnabled,
    reviews_enabled: v.reviewsEnabled,
    logo_url: orNull(v.logoUrl),
    primary_color: v.primaryColor ? normalizeHex(v.primaryColor) : null,
    background_style: v.backgroundStyle || 'dark',
    background_value: orNull(v.backgroundValue),
    welcome_text: orNull(v.welcomeText),
    terms_text: orNull(v.termsText),
  };
}

export function spotBrandingToForm(s: SpotBranding | null | undefined): SpotBrandingFormValues {
  return {
    logoUrl: s?.logoUrl ?? '',
    primaryColor: s?.primaryColor ?? '',
    backgroundStyle: s?.backgroundStyle ?? '',
    backgroundValue: s?.backgroundValue ?? '',
    welcomeText: s?.welcomeText ?? '',
    termsText: s?.termsText ?? '',
  };
}

export function spotBrandingBody(v: SpotBrandingFormValues) {
  return {
    logo_url: orNull(v.logoUrl),
    primary_color: v.primaryColor ? normalizeHex(v.primaryColor) : null,
    background_style: v.backgroundStyle || null,
    background_value: v.backgroundStyle ? orNull(v.backgroundValue) : null,
    welcome_text: orNull(v.welcomeText),
    terms_text: orNull(v.termsText),
  };
}

export function adToForm(a: AdCampaign | null): AdFormValues {
  return {
    title: a?.title ?? '',
    mediaKind: a?.mediaKind ?? 'image',
    mediaUrl: a?.mediaUrl ?? '',
    clickUrl: a?.clickUrl ?? '',
    watchSeconds: String(a?.watchSeconds ?? 15),
    freeMinutes: String(a?.freeMinutes ?? 10),
    dailyCap: String(a?.dailyCap ?? 1),
    startsOn: a?.startsOn?.slice(0, 10) ?? '',
    endsOn: a?.endsOn?.slice(0, 10) ?? '',
    allSpots: a?.allSpots ?? true,
    spotIds: a?.spotIds ?? [],
    priority: String(a?.priority ?? 0),
    active: a?.active ?? true,
  };
}

export function adBody(v: AdFormValues) {
  return {
    title: v.title.trim(),
    media_kind: v.mediaKind,
    media_url: v.mediaUrl.trim(),
    click_url: orNull(v.clickUrl),
    watch_seconds: Number(v.watchSeconds),
    free_minutes: Number(v.freeMinutes),
    daily_cap: Number(v.dailyCap),
    starts_on: orNull(v.startsOn),
    ends_on: orNull(v.endsOn),
    all_spots: v.allSpots,
    spot_ids: v.allSpots ? [] : v.spotIds,
    priority: Number(v.priority),
    active: v.active,
  };
}

/** Form values → what the captive page would get, for the live preview. */
export function formToBranding(
  v: Pick<
    ExperienceFormValues,
    'logoUrl' | 'primaryColor' | 'backgroundStyle' | 'backgroundValue' | 'welcomeText' | 'termsText'
  >,
): Branding {
  return {
    logoUrl: orNull(v.logoUrl),
    primaryColor: normalizeHex(v.primaryColor),
    backgroundStyle: v.backgroundStyle,
    backgroundValue: orNull(v.backgroundValue),
    welcomeText: orNull(v.welcomeText),
    termsText: orNull(v.termsText),
  };
}
