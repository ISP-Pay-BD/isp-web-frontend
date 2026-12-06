import { z } from 'zod';

/**
 * Client-side rules of the platform Software Settings form. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative. Limits follow the API (`settings_updates`) and
 * the constraints the inputs already declared (type="email", number min/max). Values stay strings; the
 * page converts numbers exactly as before (`Number(v) || 0`).
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const atMost = (n: number) => (v: string) => v.trim().length <= n;
/** Empty (sent as 0), or a whole number within [min, max]. */
const wholeNumberIn = (min: number, max: number, message: string) =>
  z.string().refine((v) => {
    if (v.trim() === '') return true;
    const n = Number(v);
    return Number.isInteger(n) && n >= min && n <= max;
  }, message);

/** Matches the API limit (settings.value is TEXT; Bangla is 3 bytes per character). */
export const LEGAL_MAX_CHARS = 20000;

export const softwareSettingsSchema = z.object({
  appName: z.string().refine(atMost(120), 'Keep this under 120 characters'),
  supportEmail: z
    .string()
    .refine((v) => v.trim() === '' || EMAIL.test(v.trim()), 'Enter a valid email address')
    .refine(atMost(255), 'Keep this under 255 characters'),
  supportPhone: z.string().refine(atMost(32), 'Keep this under 32 characters'),
  primaryBrandColor: z.string(),
  sessionTimeoutMinutes: wholeNumberIn(
    0,
    Number.MAX_SAFE_INTEGER,
    'Enter a whole number of 0 or more',
  ),
  yearlyDiscountMonths: wholeNumberIn(0, 11, 'Enter a whole number from 0 to 11'),
  yearlyDiscountPercent: wholeNumberIn(0, 99, 'Enter a whole number from 0 to 99'),
  allowSelfRegistration: z.boolean(),
  notificationWebhookUrl: z.string().refine(atMost(512), 'Keep this under 512 characters'),
  privacyPolicy: z
    .string()
    .refine((v) => v.length <= LEGAL_MAX_CHARS, 'Keep this under 20000 characters'),
  termsOfService: z
    .string()
    .refine((v) => v.length <= LEGAL_MAX_CHARS, 'Keep this under 20000 characters'),
});

export type SoftwareSettingsFormValues = z.infer<typeof softwareSettingsSchema>;
