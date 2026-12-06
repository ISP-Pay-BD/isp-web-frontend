import { z } from 'zod';
import { num } from '@/lib/api/case';

/**
 * Client-side rules of the purchase dialogs (requisition / bill editor, record payment, vendor form).
 * Messages are English and rendered through `te()` (bn: `validation.*`); the backend stays authoritative.
 * No schema transforms: the dialogs trim / convert exactly as they did before, so payloads are unchanged.
 */
const filled = (message: string) => z.string().refine((v) => v.trim() !== '', message);
const max = (n: number) => (v: string) => v.trim().length <= n;
const MAX_255 = 'Keep this under 255 characters';

/* ------------------------------------------------------ requisition / bill */

export const purchaseLineSchema = z.object({
  /** requisition line id of an existing line; '' for a new one. */
  lineId: z.string(),
  itemId: z.string().min(1, 'Select an item'),
  qty: z.string().refine((v) => num(v) > 0, 'Qty must be > 0'),
  rate: z.string().refine((v) => v !== '' && num(v, -1) >= 0, 'Rate must be ≥ 0'),
  unitId: z.string(),
  vendorId: z.string(),
  description: z.string(),
});

export const purchaseDocSchema = z
  .object({
    requisitionDate: z.string(),
    deadline: z.string(),
    remarks: z.string(),
    lines: z.array(purchaseLineSchema).min(1, 'Add at least one line'),
  })
  .refine((v) => !(v.deadline && v.requisitionDate && v.deadline < v.requisitionDate), {
    path: ['deadline'],
    message: 'Deadline is before the date',
  });

export type PurchaseLineValues = z.infer<typeof purchaseLineSchema>;
export type PurchaseDocValues = z.infer<typeof purchaseDocSchema>;

/* ----------------------------------------------------------- record payment */

/** Shown with the due amount by the dialog (`admin.purchase.payment.amountExceeds`). */
export const AMOUNT_EXCEEDS_DUE = 'Amount cannot exceed the amount due';

/** `due` = the bill's outstanding amount (a cent of tolerance, as before). */
export const makeBillPaymentSchema = (due: number) =>
  z.object({
    amount: z.string().superRefine((v, ctx) => {
      const value = num(v, NaN);
      if (!Number.isFinite(value) || value <= 0)
        ctx.addIssue({ code: 'custom', message: 'Amount must be greater than 0' });
      else if (value > due + 0.009) ctx.addIssue({ code: 'custom', message: AMOUNT_EXCEEDS_DUE });
    }),
    paymentDate: z.string(),
    method: z.string().min(1, 'Select a payment method'),
    reference: z.string(),
    note: z.string(),
  });

export type BillPaymentValues = z.infer<ReturnType<typeof makeBillPaymentSchema>>;

/* ------------------------------------------------------------------ vendors */

const isEmail = (v: string) => z.email().safeParse(v).success;

/** Keys match `SupplierPayload`, so the vendor dialog keeps rendering its fields from one list. */
export const vendorFormSchema = z.object({
  company_name: filled('Company name is required').refine(max(255), MAX_255),
  contact_person: filled('Contact person is required').refine(max(255), MAX_255),
  email: filled('Email is required').refine(
    (v) => v.trim() === '' || isEmail(v.trim()),
    'Enter a valid email address',
  ),
  mobile_number: filled('Mobile number is required').refine(
    (v) => v.trim() === '' || /^\+?\d{6,15}$/.test(v.trim()),
    'Mobile number must be 6–15 digits (optional leading +)',
  ),
  phone_number: z.string(),
  website: z.string(),
  facebook_url: z.string(),
  skype_id: z.string(),
  address: z.string(),
});

export type VendorFormValues = z.infer<typeof vendorFormSchema>;
