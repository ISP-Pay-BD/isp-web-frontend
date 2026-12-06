import { z } from 'zod';
import type { SmsRecipient } from '@/features/admin/sms/types';

/**
 * Client-side rules of the isp-ops CRM / catalog / settings dialogs (Leads, Mobile Plans, POP commissions,
 * RADIUS disconnect, Reminders, Services, Tax, Walled Garden). English messages, rendered through `te()`
 * (bn: `validation.*`). The schemas validate only — they never transform — so each page still builds the
 * exact payload it always sent; the backend stays authoritative.
 */

const max = (n: number, message = `Keep this under ${n} characters`) => z.string().max(n, message);
const isNumber = (v: string) => v.trim() !== '' && Number.isFinite(Number(v));
/** Empty, or a finite number ≥ 0. */
const optionalNonNegative = (message: string) => z.string().refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0), message);
/** Empty, or a whole number ≥ 0. */
const optionalWhole = (message: string) =>
  z.string().refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0 && Number.isInteger(Number(v))), message);
const required = (message: string) => z.string().refine((v) => v.trim().length > 0, message);

/* ------------------------------------------------------------------ Tax */

export const taxSettingsSchema = z
  .object({
    enabled: z.boolean(),
    label: required('Label is required').pipe(max(40)),
    ratePercent: required('Enter the tax rate').refine((v) => isNumber(v) && Number(v) >= 0 && Number(v) <= 100, 'Rate must be between 0 and 100'),
    mode: z.enum(['exclusive', 'inclusive']),
    binNumber: max(50),
    tinNumber: max(50),
    registrationNumber: max(50),
  })
  // Mirrors the backend: tax cannot be switched on with a 0 % rate.
  .refine((v) => !v.enabled || !isNumber(v.ratePercent) || Number(v.ratePercent) > 0, {
    path: ['ratePercent'],
    message: 'Enter a rate above 0 to charge tax',
  });

export type TaxSettingsValues = z.infer<typeof taxSettingsSchema>;

/* ------------------------------------------------------ POP commissions */

export const commissionRuleSchema = z
  .object({
    commission_type: z.enum(['percent', 'fixed']),
    commission_value: required('Value is required'),
    notes: max(255),
  })
  .superRefine((v, ctx) => {
    if (!v.commission_value.trim()) return;
    const n = Number(v.commission_value);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: 'custom', path: ['commission_value'], message: 'Enter 0 or a positive amount' });
    } else if (v.commission_type === 'percent' && n > 100) {
      ctx.addIssue({ code: 'custom', path: ['commission_value'], message: 'Rate must be between 0 and 100' });
    }
  });

export type CommissionRuleValues = z.infer<typeof commissionRuleSchema>;

/* ---------------------------------------------------------------- Leads */

export const leadFormSchema = z.object({
  name: required('Name is required').pipe(max(191)),
  phone: required('Phone is required').pipe(max(32)),
  email: max(191).refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address'),
  company: max(191),
  area: z.string(),
  address: max(500),
  packageId: z.string(),
  ownerId: z.string(),
  otcQuote: optionalNonNegative('Enter 0 or a positive amount'),
  notes: max(5000),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;

/* --------------------------------------------------------- Mobile plans */

export const mobilePlanSchema = z.object({
  name: required('Title is required').pipe(max(255)),
  operator: required('Operator is required').pipe(max(64)),
  data_gb: optionalNonNegative('Enter 0 or more'),
  minutes: optionalWhole('Enter whole minutes, 0 or more'),
  validity_days: required('Validity is required').pipe(optionalWhole('Enter whole days, 0 or more')),
  price: required('Price is required').pipe(optionalNonNegative('Enter 0 or a positive amount')),
  active: z.boolean(),
});

export type MobilePlanValues = z.infer<typeof mobilePlanSchema>;

/* ------------------------------------------------------------- Services */

export const catalogServiceSchema = z.object({
  name: required('Name is required').pipe(max(255)),
  code: max(64),
  category: z.enum(['installation', 'relocation', 'repair', 'maintenance', 'other']),
  price: required('Price is required').pipe(optionalNonNegative('Enter 0 or a positive amount')),
  description: max(1000),
  active: z.boolean(),
});

export type CatalogServiceValues = z.infer<typeof catalogServiceSchema>;

/* ------------------------------------------------------ RADIUS (CoA/PoD) */

/** `fallbackRouterId` is the router the select shows when the user has not picked one (the first NAS). */
export const coaDisconnectSchema = (opts: { fallbackRouterId?: string }) =>
  z
    .object({
      username: required('Enter a PPPoE username').pipe(max(100, 'At most 100 characters')),
      routerId: z.string(),
    })
    .refine((v) => Boolean(v.routerId || opts.fallbackRouterId), { path: ['routerId'], message: 'Select a router' });

export type CoaDisconnectValues = z.infer<ReturnType<typeof coaDisconnectSchema>>;

/* ------------------------------------------------------------ Reminders */

const smsRecipient = z.custom<SmsRecipient | null>((v) => v === null || (typeof v === 'object' && v !== null && 'id' in v));

export const sendReminderSchema = z
  .object({
    customer: smsRecipient,
    channel: z.enum(['sms', 'whatsapp']),
    templateId: z.string(),
    message: z.string(),
  })
  .refine((v) => v.customer !== null, { path: ['customer'], message: 'Select a customer' })
  .refine((v) => v.templateId !== '' || v.message.trim() !== '', { path: ['message'], message: 'Choose a template or write a message' });

export type SendReminderValues = z.infer<typeof sendReminderSchema>;

/* -------------------------------------------------------- Walled garden */

/** Mirrors the backend rule: host name / wildcard / IP, no spaces or punctuation. */
const HOST_RE = /^[a-z0-9*][a-z0-9*.-]{0,252}$/;

/** The host as it is saved: trimmed and lower-cased. */
export const normalizeWalledGardenHost = (v: string) => v.trim().toLowerCase();

export const walledGardenRuleSchema = z.object({
  dstHost: required('Destination host is required').refine((v) => {
    const host = normalizeWalledGardenHost(v);
    return HOST_RE.test(host) && /[a-z0-9]/.test(host);
  }, 'Use a host like *.bkash.com or an IP address'),
  action: z.enum(['allow', 'deny']),
  comment: max(120, 'At most 120 characters'),
  enabled: z.boolean(),
});

export type WalledGardenRuleValues = z.infer<typeof walledGardenRuleSchema>;
