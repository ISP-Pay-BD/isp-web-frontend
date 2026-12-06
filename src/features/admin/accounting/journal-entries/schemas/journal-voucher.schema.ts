import { z } from 'zod';
import { num } from '@/lib/api/case';

/**
 * Client-side rules of the "Record Journal Voucher" dialog. Snake_case keys so the backend's 422
 * details (`lines.N.account_id`, …) map straight onto fields. English messages, rendered through
 * `te()` (bn: `validation.*`); the backend stays authoritative.
 */
export const voucherCents = (v: string) => Math.round(num(v) * 100);

const amount = z
  .string()
  .refine((v) => v.trim() === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), 'Enter 0 or a positive amount');

export const journalLineSchema = z
  .object({
    account_id: z.string().min(1, 'Choose an account'),
    debit: amount,
    credit: amount,
  })
  .refine((l) => voucherCents(l.debit) > 0 !== voucherCents(l.credit) > 0, {
    message: 'Enter either a debit or a credit amount',
  });

export const journalVoucherSchema = z.object({
  entry_date: z.string().min(1, 'Date is required'),
  description: z.string().trim().min(1, 'Description is required').max(255, 'Keep this under 255 characters'),
  lines: z
    .array(journalLineSchema)
    .min(2, 'Add at least two lines')
    .refine(
      (lines) => lines.reduce((s, l) => s + voucherCents(l.debit) - voucherCents(l.credit), 0) === 0,
      'Total debits must equal total credits',
    ),
});

export type JournalVoucherValues = z.infer<typeof journalVoucherSchema>;
