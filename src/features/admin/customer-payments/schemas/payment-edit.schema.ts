import { z } from 'zod';

/** Edit page → PATCH /v1/payments/{id}. Limits mirror Rust `UpdatePaymentRequest`. */
export const paymentEditSchema = z
  .object({
    amountBdt: z.coerce.number().positive('Amount must be greater than 0').max(10_000_000, 'Amount is too large'),
    month: z.string().min(1, 'Choose the billing month').max(32, 'Too long'),
    method: z.string().min(1, 'Choose how the money was received').max(64, 'Too long'),
    status: z.enum(['successful', 'pending', 'failed']),
    reference: z.string().max(128, 'Too long').optional(),
    note: z.string().max(512, 'Too long').optional(),
    /** datetime-local value (`YYYY-MM-DDTHH:mm`); blank = let the backend decide. */
    paidAt: z
      .string()
      .regex(/^$|^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, 'Enter a valid date and time')
      .optional(),
  });

export type PaymentEditValues = z.infer<typeof paymentEditSchema>;
