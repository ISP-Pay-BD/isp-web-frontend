import { z } from 'zod';

/** Form → POST /v1/reseller/customer-payments/{rid} {customer, amount, month, status, paid_via, method_trx, comment}. */
export const paymentSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  customerName: z.string().optional(),
  amountBdt: z.coerce.number().positive('Amount must be greater than 0'),
  billingMonth: z.string().min(1, 'Choose the billing month'),
  method: z.string().min(1, 'Choose how the money was received'),
  status: z.enum(['successful', 'pending', 'failed']),
  trxId: z.string().max(100, 'Too long').optional(),
  note: z.string().max(255, 'Too long').optional(),
});

export type PaymentFormValues = z.infer<typeof paymentSchema>;

export interface RecordPaymentInput {
  customerId: string;
  amountBdt: number;
  billingMonth: string;
  status: 'successful' | 'pending' | 'failed';
  method: string;
  trxId?: string;
  note?: string;
  /** L2-16: one key per intended payment; a retried POST with the same key records nothing new. */
  idempotencyKey?: string;
}

/** Submit mapping: optional trx id / note are trimmed and only sent when non-blank. */
export function toPaymentCreateBody(input: RecordPaymentInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    customer: Number(input.customerId),
    amount: input.amountBdt,
    month: input.billingMonth,
    status: input.status,
    paid_via: input.method,
  };
  if (input.trxId?.trim()) body.method_trx = input.trxId.trim();
  if (input.note?.trim()) body.comment = input.note.trim();
  if (input.idempotencyKey) body.idempotency_key = input.idempotencyKey;
  return body;
}
