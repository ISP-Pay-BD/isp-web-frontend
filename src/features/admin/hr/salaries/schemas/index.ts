import { z } from 'zod';

/** Mirrors EmployeePaymentServicePart01Segment::paymentErrors. */
export const salaryPaymentSchema = z
  .object({
    employeeId: z.string().min(1, 'Select employee'),
    month: z.string().min(1, 'Select payment month'),
    year: z.number().int().min(2000, 'Invalid year').max(2100, 'Invalid year'),
    amount: z.number({ message: 'Enter payment amount' }).positive('Enter payment amount'),
    status: z.enum(['successful', 'pending', 'failed']),
    paidVia: z.string(),
    methodTrx: z.string().max(100, 'Reference is too long'),
    deductAdvances: z.boolean(),
  })
  .refine((v) => v.status !== 'successful' || v.paidVia !== '', {
    path: ['paidVia'],
    message: 'Select payment method',
  });

export type SalaryPaymentFormValues = z.infer<typeof salaryPaymentSchema>;

/** Edit of a recorded salary payment — PHP `EmployeePayment::update` (same paymentErrors rules, no employee change). */
export const salaryPaymentEditSchema = z
  .object({
    month: z.string().min(1, 'Select payment month'),
    year: z.number().int().min(2000, 'Invalid year').max(2100, 'Invalid year'),
    amount: z.number({ message: 'Enter payment amount' }).positive('Enter payment amount').max(10_000_000, 'Amount is too large'),
    status: z.enum(['successful', 'pending', 'failed']),
    paidVia: z.string(),
    methodTrx: z.string().max(100, 'Reference is too long'),
  })
  .refine((v) => v.status !== 'successful' || v.paidVia !== '', {
    path: ['paidVia'],
    message: 'Select payment method',
  });

export type SalaryPaymentEditValues = z.infer<typeof salaryPaymentEditSchema>;

/** Body for PUT /v1/reseller/employee-payments/{rid}/{id} (amount in taka, PHP field names). */
export function toSalaryUpdateBody(v: SalaryPaymentEditValues) {
  return {
    amount: v.amount,
    month: v.month,
    year: String(v.year),
    status: v.status,
    paid_via: v.paidVia,
    method_trx: v.methodTrx.trim(),
  };
}
