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

/** Rust `UpdatePlatformAdminRequest` + PHP `Admin::update` rules; blank password keeps the current one. */
export const adminEditSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is required').max(120),
    email: z.string().trim().email('Enter a valid email').max(190),
    username: optionalText(60),
    mobile: z.string().trim().min(1, 'Enter the mobile number').max(32),
    address: z.string().trim().min(1, 'Enter the address').max(500),
    areaId: z.string(),
    autoDisconnect: z.boolean(),
    password: z
      .string()
      .max(128)
      .refine((v) => v === '' || v.length >= 8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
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
    /** Blank = the package price (PHP `updateSubscription`). */
    amount: z
      .string()
      .trim()
      .refine((v) => v === '' || Number(v) > 0, 'Enter an amount above zero, or leave it blank'),
    paidVia: z.string(),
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
  if (v.subscriptionMode === 'trial') {
    body.trial_ends_at = toPhpDateTime(v.trialEndsAt || v.willExpire);
  } else {
    body.paid_via = v.paidVia;
    if (v.amount) body.amount = v.amount;
  }
  return body;
}

/** PHP `admin_subscription.php` "Paid Via / Method" options. */
export const PAID_VIA_OPTIONS = ['Manual', 'Cash', 'bKash', 'Nagad', 'Bank'] as const;

/** PHP `admin_subscription.php` quick-expiry buttons. */
export const QUICK_EXPIRY = [
  { days: 7, mode: 'trial', key: 'trial7', label: '7d Free Trial' },
  { days: 14, mode: 'trial', key: 'trial14', label: '14d Free Trial' },
  { days: 30, mode: 'fixed', key: 'paid30', label: '+30d Paid' },
  { days: 365, mode: 'fixed', key: 'paid365', label: '+1 Year Paid' },
] as const;
