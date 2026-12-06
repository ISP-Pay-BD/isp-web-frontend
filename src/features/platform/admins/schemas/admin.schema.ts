import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max);

/** Rust `CreatePlatformAdminRequest` (POST /v1/platform/admins). */
export const adminCreateSchema = z.object({
  tenantId: z.string().trim().min(1, 'Select a portal'),
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid email').max(190),
  username: optionalText(60),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});
export type AdminCreateValues = z.infer<typeof adminCreateSchema>;

/** Rust `UpdatePlatformAdminRequest` (PATCH /v1/platform/admins/{id}); blank password keeps the current one. */
export const adminEditSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid email').max(190),
  username: optionalText(60),
  password: z
    .string()
    .max(128)
    .refine((v) => v === '' || v.length >= 8, 'Password must be at least 8 characters'),
});
export type AdminEditValues = z.infer<typeof adminEditSchema>;

const dateTime = z.string().trim().min(1, 'Select a date');

/** PHP `Admin::updateSubscription` rules (Admin.php:1208): package, renewal and expiry dates are required. */
export const adminSubscriptionSchema = z
  .object({
    packageId: z.string().trim().min(1, 'Select a package'),
    lastRenewed: dateTime,
    willExpire: dateTime,
    subscriptionMode: z.enum(['fixed', 'trial']),
    trialEndsAt: z.string().trim(),
  })
  .refine((v) => new Date(v.willExpire) >= new Date(v.lastRenewed), {
    path: ['willExpire'],
    message: 'Expiry must be after the renewal date',
  });
export type AdminSubscriptionValues = z.infer<typeof adminSubscriptionSchema>;

/** `<input type="datetime-local">` value → PHP `Y-m-d H:i:s`. */
export function toPhpDateTime(value: string): string {
  const v = value.trim();
  if (!v) return '';
  const [date, time = '00:00'] = v.split('T');
  return `${date} ${time.length === 5 ? `${time}:00` : time}`;
}

/** `Y-m-d H:i:s` (or ISO) → `<input type="datetime-local">` value. */
export function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return '';
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(value.trim());
  if (m) return `${m[1]}T${m[2]}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? `${value.trim()}T00:00` : '';
}

/** Body for PUT /v1/platform/admins/{id}/subscription — all strings (PHP form fields). */
export function toSubscriptionPayload(v: AdminSubscriptionValues): Record<string, string> {
  const body: Record<string, string> = {
    package_id: v.packageId,
    last_renewed: toPhpDateTime(v.lastRenewed),
    will_expire: toPhpDateTime(v.willExpire),
    subscription_mode: v.subscriptionMode,
  };
  if (v.subscriptionMode === 'trial') body.trial_ends_at = toPhpDateTime(v.trialEndsAt || v.willExpire);
  return body;
}
