import { z } from 'zod';

/**
 * Client-side rules of the platform admin-package dialog and the yearly-discount card. English messages,
 * rendered through `te()` (bn: `validation.*`). Values stay strings — an empty number field is sent as 0,
 * exactly as before — and the page converts them on submit; the backend stays authoritative.
 */
const isNumber = (v: string) => v.trim() !== '' && Number.isFinite(Number(v));
/** Empty (sent as 0), or a finite number ≥ 0. */
const amount = z.string().refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0), 'Enter 0 or a positive amount');
/** Empty (sent as 0), or a whole number between `min` and `max`. */
const whole = (message: string, max = Number.MAX_SAFE_INTEGER) =>
  z.string().refine((v) => v.trim() === '' || (isNumber(v) && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= max), message);

export const adminPackageSchema = z.object({
  name: z
    .string()
    .refine((v) => v.trim().length > 0, 'Name is required')
    .pipe(z.string().max(255, 'Keep this under 255 characters')),
  price: amount,
  pricing_type: z.enum(['weekly', 'monthly', 'yearly']),
  plan_type: z.enum(['fixed', 'payg', 'custom']),
  max_customers: whole('Enter a whole number, 0 or more'),
  preview_days: whole('Enter whole days, 0 or more'),
  base_fee: amount,
  per_user_rate: amount,
  min_topup: amount,
  trial_days: whole('Enter whole days, 0 or more'),
  is_public: z.boolean(),
  is_active: z.boolean(),
  sort_order: whole('Enter a whole number, 0 or more'),
  features_text: z.string(),
  assigned_user_id: z.string(),
});

export type AdminPackageFormValues = z.infer<typeof adminPackageSchema>;

/** Rust `SavePricingSettingsRequest`: months 0–11, percent 0–99. */
export const pricingSettingsSchema = z.object({
  months: whole('Use 0 to 11 months', 11),
  percent: whole('Use a whole number from 0 to 99', 99),
});

export type PricingSettingsValues = z.infer<typeof pricingSettingsSchema>;
