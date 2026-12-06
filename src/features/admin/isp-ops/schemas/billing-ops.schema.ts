import { z } from 'zod';
import type { CustomerOption as InventoryCustomerOption } from '@/features/admin/inventory/api';
import { ADDON_BILLING_TYPES, ADDON_CATEGORIES, type CustomerOption as CatalogCustomerOption } from '../catalog.types';
import type { BillingCustomerOption, ContractStatus } from '../hooks/use-billing-config';
import type { CustomerOption as NetCustomerOption, } from '../hooks/use-network-ops';

/**
 * Client-side rules of the isp-ops billing / commerce dialogs (Credits, Contracts, Add-ons, Billing policy, SLA,
 * Dealers, CPE assign, Hotspot vouchers). English messages, rendered through `te()` (bn: `validation.*`); the
 * backend stays authoritative. Schemas only validate — values are never transformed, so the pages build the
 * same API payloads (trimming, Number(), empty → null) they always did.
 */

const isObjectWithId = (v: unknown) => typeof v === 'object' && v !== null && 'id' in v;
const pickedOption = <T>() => z.custom<T | null>((v) => v === null || isObjectWithId(v));

/** Non-blank text (whitespace-only fails) — the value itself is left untouched. */
const requiredText = (message: string) => z.string().refine((v) => v.trim().length > 0, message);

const isNumber = (v: string) => v.trim() !== '' && Number.isFinite(Number(v));
const inRange = (v: string, min: number, max: number) => isNumber(v) && Number(v) >= min && Number(v) <= max;
const isWhole = (v: string) => isNumber(v) && Number.isInteger(Number(v));

/** Empty, or a finite number ≥ 0 (the page maps empty to 0 / null as before). */
const optionalAmount = z.string().refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0), 'Enter 0 or a positive amount');

/** Required money amount, at least 0.01. */
const positiveAmount = z
  .string()
  .refine((v) => v.trim() !== '', 'Enter the amount')
  .refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0.01), 'Amount must be at least 0.01');

const endNotBeforeStart = (v: { startDate: string; endDate: string }) => !v.startDate || !v.endDate || v.endDate >= v.startDate;
const END_DATE_ISSUE = { path: ['endDate'], message: 'End date cannot be before the start date' };

/* -------------------------------------------------------------- credits */

const creditReason = requiredText('Reason is required').max(255, 'Keep this under 255 characters');

export const creditNoteEditSchema = z.object({
  amount: positiveAmount,
  reason: creditReason,
});

export type CreditNoteEditValues = z.infer<typeof creditNoteEditSchema>;

export const issueCreditSchema = z.object({
  customer: pickedOption<BillingCustomerOption>().refine((v): boolean => v !== null, 'Choose a customer'),
  amount: positiveAmount,
  reason: creditReason,
});

export type IssueCreditValues = z.infer<typeof issueCreditSchema>;

/* ------------------------------------------------------------ contracts */

export const contractFormSchema = (opts: { isNew: boolean }) =>
  z
    .object({
      customer: opts.isNew
        ? pickedOption<BillingCustomerOption>().refine((v): boolean => v !== null, 'Choose a customer')
        : pickedOption<BillingCustomerOption>(),
      title: requiredText('Title is required').max(150, 'Keep this under 150 characters'),
      startDate: z.string().min(1, 'Start date is required'),
      endDate: z.string(),
      monthlyValue: optionalAmount,
      status: z.custom<ContractStatus>((v) => typeof v === 'string' && v.length > 0),
      slaNotes: z.string().max(2000, 'Keep this under 2000 characters'),
    })
    .refine(endNotBeforeStart, END_DATE_ISSUE);

export type ContractFormValues = z.infer<ReturnType<typeof contractFormSchema>>;

/* --------------------------------------------------------------- add-ons */

export const addonFormSchema = z.object({
  name: requiredText('Title is required').max(255, 'Keep this under 255 characters'),
  category: z.enum(ADDON_CATEGORIES),
  price: z
    .string()
    .refine((v) => v.trim() !== '', 'Price is required')
    .refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0), 'Enter 0 or a positive amount'),
  billing_type: z.enum(ADDON_BILLING_TYPES),
  description: z.string().max(1000, 'Keep this under 1000 characters'),
  active: z.boolean(),
});

export type AddonFormValues = z.infer<typeof addonFormSchema>;

export const addonAssignSchema = z
  .object({
    customer: z.array(z.custom<CatalogCustomerOption>(isObjectWithId)).min(1, 'Choose a customer'),
    addonId: z.string().min(1, 'Select an add-on'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string(),
  })
  .refine(endNotBeforeStart, END_DATE_ISSUE);

export type AddonAssignValues = z.infer<typeof addonAssignSchema>;

/* ------------------------------------------------------- billing policy */

export const billingPolicySchema = z
  .object({
    billingCycleDay: z.string().refine((v) => isWhole(v) && inRange(v, 1, 28), 'Enter a day from 1 to 28'),
    graceDays: z.string().refine((v) => isWhole(v) && inRange(v, 0, 60), 'Enter whole days from 0 to 60'),
    autoSuspendOn: z.boolean(),
    autoSuspendDays: z.string(),
    lateFeeAmount: optionalAmount,
    lateFeePercent: z.string().refine((v) => v.trim() === '' || inRange(v, 0, 100), 'Enter a percent from 0 to 100'),
    reconnectionFee: optionalAmount,
  })
  // The days field is disabled (and was skipped by the browser) while auto-suspend is off.
  .refine((v) => !v.autoSuspendOn || (isWhole(v.autoSuspendDays) && inRange(v.autoSuspendDays, 0, 90)), {
    path: ['autoSuspendDays'],
    message: 'Enter whole days from 0 to 90',
  });

export type BillingPolicyValues = z.infer<typeof billingPolicySchema>;

export const collectChargeSchema = z.object({
  paymentId: z.string().regex(/^[0-9]*$/, 'Digits only'),
  note: z.string().max(500, 'Keep this under 500 characters'),
});

export type CollectChargeValues = z.infer<typeof collectChargeSchema>;

/* -------------------------------------------------------- bandwidth SLA */

export const slaFormSchema = z
  .object({
    name: requiredText('Name is required').max(191, 'Keep this under 191 characters'),
    scope: z.enum(['package', 'customer']),
    packageId: z.string(),
    customer: pickedOption<NetCustomerOption>(),
    committedMbps: z
      .string()
      .refine((v) => v.trim() !== '', 'Committed rate is required')
      .refine((v) => v.trim() === '' || (isNumber(v) && Number(v) >= 0.01), 'Committed rate must be at least 0.01 Mbps'),
    uptimeTargetPct: z
      .string()
      .refine((v) => v.trim() !== '', 'Uptime target is required')
      .refine((v) => v.trim() === '' || inRange(v, 0.01, 100), 'Uptime target must be between 0.01 and 100'),
    status: z.enum(['active', 'inactive']),
    notes: z.string(),
  })
  .refine((v) => v.scope !== 'package' || v.packageId !== '', { path: ['packageId'], message: 'Select a package' })
  .refine((v) => v.scope !== 'customer' || v.customer !== null, { path: ['customer'], message: 'Select a customer' });

export type SlaFormValues = z.infer<typeof slaFormSchema>;

/* -------------------------------------------------------------- dealers */

export const dealerFormSchema = z.object({
  name: requiredText('Name is required').max(255, 'Keep this under 255 characters'),
  contact_person: z.string().max(255, 'Keep this under 255 characters'),
  mobile: z.string().max(32, 'Keep this under 32 characters'),
  area_id: z.string(),
  commission_percent: z.string().refine((v) => v.trim() === '' || inRange(v, 0, 100), 'Enter a percent from 0 to 100'),
  status: z.enum(['active', 'inactive']),
});

export type DealerFormValues = z.infer<typeof dealerFormSchema>;

/* ----------------------------------------------------------- CPE assign */

export const cpeAssignSchema = z.object({
  itemId: z.string().min(1, 'Select the device item'),
  locationId: z.string().min(1, 'Select the source location'),
  customer: pickedOption<InventoryCustomerOption>().refine((v): boolean => v !== null, 'Select a customer'),
  serialNo: requiredText('Serial number is required').max(128, 'Keep this under 128 characters'),
  macAddress: z.string().max(64, 'Keep this under 64 characters'),
  note: z.string().max(500, 'Keep this under 500 characters'),
});

export type CpeAssignValues = z.infer<typeof cpeAssignSchema>;

export const cpeReturnSchema = z.object({
  locationId: z.string(),
  note: z.string().max(500, 'Keep this under 500 characters'),
});

export type CpeReturnValues = z.infer<typeof cpeReturnSchema>;

/* ------------------------------------------------------ hotspot vouchers */

export const VOUCHER_DURATION_RE = /^(\d{1,4}[wdhm]){1,4}$/;

export const voucherGenerateSchema = z.object({
  profile: z.string(),
  qty: z.string().refine((v) => isWhole(v) && inRange(v, 1, 500), 'Between 1 and 500'),
  codeLength: z.string().refine((v) => isWhole(v) && inRange(v, 3, 12), 'Between 3 and 12'),
  prefix: z.string().refine((v) => !v || /^[A-Za-z0-9]{1,16}$/.test(v), 'Letters and digits only'),
  timeLimit: z.string().refine((v) => !v || VOUCHER_DURATION_RE.test(v), 'Use a duration like 12h or 1d'),
  dataLimitMb: z.string().refine((v) => v.trim() === '' || (isWhole(v) && Number(v) >= 0), 'Enter a whole number of MB'),
  batch: z.string().max(40, 'At most 40 characters'),
});

export type VoucherGenerateValues = z.infer<typeof voucherGenerateSchema>;
