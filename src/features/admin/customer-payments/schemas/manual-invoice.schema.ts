import { z } from 'zod';

/** Manual invoice dialog → POST /v1/payments/manual-invoice. Limits mirror Rust `SaveManualInvoiceRequest`. */
export const manualInvoiceSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amountBdt: z.coerce.number().positive('Amount must be greater than 0').max(10_000_000, 'Amount is too large'),
  month: z.string().min(1, 'Choose the billing month').max(32, 'Too long'),
  note: z.string().max(512, 'Too long').optional(),
});

export type ManualInvoiceValues = z.infer<typeof manualInvoiceSchema>;
