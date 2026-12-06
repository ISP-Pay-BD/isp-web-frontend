import { z } from 'zod';
import { isValidMac } from '@/lib/format/network';
import type { HotspotExpiredMode } from '../types';

/**
 * Client-side rules of the hotspot dialogs (package profiles, users, time-limit extension). English
 * messages, rendered through `te()` (bn: `validation.*`). The schemas validate only — they never
 * transform — so each dialog still builds the exact payload it always sent; the router stays authoritative.
 */

/** RouterOS duration the backend accepts for limits/extensions: 30m, 12h, 1d, 1w2d… */
export const DURATION_RE = /^(\d{1,4}[wdhm]){1,4}$/;
const RATE_RE = /^[0-9A-Za-z/ .:-]{1,64}$/;
const EXPIRED_MODE_VALUES = ['0', 'rem', 'ntf', 'remc', 'ntfc'] as const satisfies readonly HotspotExpiredMode[];

/** Empty, or a finite number ≥ 0. */
const optionalNonNegative = (message: string) =>
  z.string().refine((v) => v.trim() === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), message);

/* ------------------------------------------------------------- profiles */

export const hotspotProfileSchema = z.object({
  name: z.string().refine((v) => v.trim() !== '' && !/[",]/.test(v), 'Name is required (no quotes or commas)'),
  rateLimit: z.string().refine((v) => v === '' || RATE_RE.test(v), 'Use the RouterOS form, e.g. 10M/10M'),
  validity: z.string().refine((v) => v === '' || DURATION_RE.test(v), 'Use a duration like 12h, 1d or 30d'),
  priceBdt: optionalNonNegative('Enter 0 or a positive amount'),
  sellingPriceBdt: optionalNonNegative('Enter 0 or a positive amount'),
  sharedUsers: z.string().regex(/^[1-9]\d*$/, 'At least 1'),
  addressPool: z.string(),
  parentQueue: z.string(),
  expiredMode: z.enum(EXPIRED_MODE_VALUES),
  lockUser: z.boolean(),
});

export type HotspotProfileValues = z.infer<typeof hotspotProfileSchema>;

/* ---------------------------------------------------------------- users */

/** `fallbackProfile` is the profile the select shows when none is picked (the router's first one). */
export const createHotspotUserSchema = (opts: { fallbackProfile: string }) =>
  z
    .object({
      name: z
        .string()
        .refine((v) => v.trim() !== '', 'Username is required')
        .refine((v) => v.trim() === '' || !/\s/.test(v), 'No spaces in usernames'),
      password: z.string().min(1, 'Password is required'),
      profile: z.string(),
      server: z.string(),
      macAddress: z.string().refine((v) => v === '' || isValidMac(v), 'Use the form AA:BB:CC:DD:EE:FF'),
      timeLimit: z.string().refine((v) => v === '' || DURATION_RE.test(v), 'Use a duration like 12h or 1d'),
      dataLimitMb: optionalNonNegative('Enter 0 or more'),
      comment: z.string(),
    })
    .refine((v) => Boolean(v.profile || opts.fallbackProfile), { path: ['profile'], message: 'Select a profile' });

export type CreateHotspotUserValues = z.infer<ReturnType<typeof createHotspotUserSchema>>;

export const extendTimeSchema = z.object({
  duration: z.string().refine((v) => DURATION_RE.test(v.trim()), 'Use a duration like 30m, 12h, 1d or 1w.'),
});

export type ExtendTimeValues = z.infer<typeof extendTimeSchema>;
