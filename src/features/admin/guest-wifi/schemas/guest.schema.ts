import { z } from 'zod';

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
const money = z
  .string()
  .trim()
  .refine((v) => /^\d+(\.\d{1,2})?$/.test(v), 'Enter an amount like 20 or 19.50');
const coord = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max),
      'Enter a valid coordinate',
    );

/** "19.50" → 1950 paisa. */
export function toCents(v: string): number {
  const [taka, paisa = ''] = v.trim().split('.');
  return Number(taka || 0) * 100 + Number((paisa + '00').slice(0, 2));
}

/** 1950 paisa → "19.50", 2000 → "20". */
export function fromCents(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

/** Mirrors backend SettingsRequest. */
export const settingsSchema = z.object({
  enabled: z.boolean(),
  ownerSharePercent: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100,
      'Enter a share between 0 and 100',
    ),
  trialMinutes: whole(0, 1440, 'Enter 0 to 1440 minutes'),
  minPayout: money,
  publicSsid: z
    .string()
    .trim()
    .min(1, 'Enter the guest network name')
    .max(32, 'Keep it under 32 characters'),
  portalTitle: z.string().trim().max(128, 'Keep it under 128 characters'),
});
export type SettingsFormValues = z.infer<typeof settingsSchema>;

/** Mirrors backend SpotRequest. */
export const spotSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(128, 'Keep it under 128 characters'),
    ownerCustomerId: z.string(),
    deviceKind: z.enum(['openwrt', 'mikrotik']),
    nasId: z.string(),
    sharingEnabled: z.boolean(),
    scheduleEnabled: z.boolean(),
    scheduleFrom: z.string(),
    scheduleTo: z.string(),
    maxGuests: whole(1, 500, 'Enter 1 to 500 guests'),
    guestDownKbps: whole(64, 1_000_000, 'Enter 64 to 1000000 kbps'),
    guestUpKbps: whole(64, 1_000_000, 'Enter 64 to 1000000 kbps'),
    ownerSharePercent: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100),
        'Enter a share between 0 and 100',
      ),
    address: z.string().trim().max(255, 'Keep it under 255 characters'),
    latitude: coord(-90, 90),
    longitude: coord(-180, 180),
    disabled: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.scheduleEnabled) return;
    if (!time.test(v.scheduleFrom))
      ctx.addIssue({ code: 'custom', path: ['scheduleFrom'], message: 'Enter a time like 08:00' });
    if (!time.test(v.scheduleTo))
      ctx.addIssue({ code: 'custom', path: ['scheduleTo'], message: 'Enter a time like 22:00' });
  });
export type SpotFormValues = z.infer<typeof spotSchema>;

/** Mirrors backend PlanRequest. */
export const planSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(64, 'Keep it under 64 characters'),
  durationMinutes: whole(1, 525_600, 'Enter the length in minutes'),
  dataLimitMb: optionalWhole(1, 10_000_000, 'Enter whole megabytes or leave empty'),
  price: money,
  downKbps: optionalWhole(64, 1_000_000, 'Enter 64 to 1000000 kbps or leave empty'),
  upKbps: optionalWhole(64, 1_000_000, 'Enter 64 to 1000000 kbps or leave empty'),
  active: z.boolean(),
  sortOrder: optionalWhole(0, 9999, 'Enter a number'),
});
export type PlanFormValues = z.infer<typeof planSchema>;

/** Field → first error message, for forms without react-hook-form. */
export function fieldErrors(error: z.ZodError | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error?.issues ?? []) {
    const key = String(issue.path[0] ?? '');
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/** Voucher batch size the backend accepts (1–500), or null. */
export function voucherCount(v: string): number | null {
  const s = v.trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 500 ? n : null;
}
