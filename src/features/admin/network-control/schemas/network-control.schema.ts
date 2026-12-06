import { z } from 'zod';
import { DAYS, cleanMac } from '../types';

const time = /^([01]\d|2[0-3]):[0-5]\d$/;
const whole = (min: number, max: number, msg: string) =>
  z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max, msg);
const optionalWhole = (min: number, max: number, msg: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max), msg);
const days = z.array(z.enum(DAYS)).min(1, 'Pick at least one day');
const ip = /^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]+:[0-9a-f:]*$/i;

/** Mirrors backend ImageRequest. */
export const imageSchema = z.object({
  vendor: z.enum(['openwrt', 'mikrotik']),
  model: z.string().trim().min(1, 'Enter the router model').max(96, 'Keep it under 96 characters'),
  version: z
    .string()
    .trim()
    .min(1, 'Enter the firmware version')
    .max(64, 'Keep it under 64 characters'),
  url: z
    .string()
    .trim()
    .refine((v) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(v), 'Enter an http(s) download link'),
  sha256: z
    .string()
    .trim()
    .refine((v) => /^[0-9a-fA-F]{64}$/.test(v), 'Enter the 64-character sha256'),
  sizeBytes: optionalWhole(1, Number.MAX_SAFE_INTEGER, 'Enter the size in bytes or leave empty'),
  releaseNotes: z.string().max(5000, 'Keep it under 5000 characters'),
  active: z.boolean(),
});
export type ImageFormValues = z.infer<typeof imageSchema>;

/** Mirrors backend RolloutRequest. */
export const rolloutSchema = z
  .object({
    imageId: z.string().refine((v) => /^\d+$/.test(v), 'Pick a firmware image'),
    name: z.string().trim().min(1, 'Enter a name').max(128, 'Keep it under 128 characters'),
    spotIds: z.array(z.number()),
    batchMode: z.enum(['size', 'percent']),
    batchSize: whole(1, 1000, 'Enter 1 to 1000 routers'),
    batchPercent: whole(1, 100, 'Enter 1 to 100 percent'),
    batchIntervalMinutes: whole(0, 10080, 'Enter 0 to 10080 minutes'),
    failureThresholdPercent: whole(1, 100, 'Enter 1 to 100 percent'),
    minReports: whole(1, 1000, 'Enter 1 to 1000 reports'),
    deviceTimeoutMinutes: whole(10, 1440, 'Enter 10 to 1440 minutes'),
    startNow: z.boolean(),
    scheduledAt: z.string(),
  })
  .refine((v) => v.startNow || !Number.isNaN(Date.parse(v.scheduledAt)), {
    message: 'Pick a start date and time',
    path: ['scheduledAt'],
  });
export type RolloutFormValues = z.infer<typeof rolloutSchema>;

/** Mirrors backend WindowRequest (speed schedule). */
export const windowSchema = z.object({
  spotId: z.string(),
  label: z.string().trim().max(64, 'Keep it under 64 characters'),
  days,
  from: z.string().regex(time, 'Enter a time like 06:00'),
  to: z.string().regex(time, 'Enter a time like 06:00'),
  downKbps: whole(64, 1_000_000, 'Enter 64 to 1000000 kbps'),
  upKbps: whole(64, 1_000_000, 'Enter 64 to 1000000 kbps'),
  enabled: z.boolean(),
});
export type WindowFormValues = z.infer<typeof windowSchema>;

/** Mirrors backend ProfileRequest (DNS filter). */
export const profileSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(64, 'Keep it under 64 characters'),
    blockAdult: z.boolean(),
    blockGambling: z.boolean(),
    blockMalware: z.boolean(),
    blockSocial: z.boolean(),
    safeSearch: z.boolean(),
    provider: z.enum(['cleanbrowsing', 'opendns', 'custom']),
    customDns: z.string().max(255, 'Keep it under 255 characters'),
    blocklist: z.string().max(60000, 'The list is too long'),
    allowlist: z.string().max(60000, 'The list is too long'),
    isDefault: z.boolean(),
  })
  .refine(
    (v) => v.provider !== 'custom' || v.customDns.split(/[\s,]+/).some((s) => ip.test(s.trim())),
    { message: 'Enter at least one DNS server IP', path: ['customDns'] },
  );
export type ProfileFormValues = z.infer<typeof profileSchema>;

/** Off-time of a parental control device. */
export const ruleSchema = z
  .object({
    days,
    from: z.string().regex(time, 'Enter a time like 22:00'),
    to: z.string().regex(time, 'Enter a time like 07:00'),
    enabled: z.boolean(),
  })
  .refine((r) => r.from !== r.to, { message: 'Start and end must differ', path: ['to'] });

/** Mirrors backend DeviceRequest (parental control). */
export const deviceSchema = z.object({
  macAddress: z
    .string()
    .refine((v) => cleanMac(v) !== null, 'Enter a MAC address like AA:BB:CC:DD:EE:FF'),
  label: z
    .string()
    .trim()
    .min(1, 'Enter a name for the device')
    .max(64, 'Keep it under 64 characters'),
  spotId: z.string(),
  rules: z.array(ruleSchema).max(10, 'At most 10 off-times'),
});
export type DeviceFormValues = z.infer<typeof deviceSchema>;
export type RuleFormValues = z.infer<typeof ruleSchema>;
