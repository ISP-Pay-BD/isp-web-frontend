import { z } from 'zod';

/**
 * Client-side rules of the bandwidth dialogs (mirror the backend `bandwidth` validators); the
 * backend stays authoritative and its `details` are mapped back onto the same fields.
 * Messages are English; the dialogs render them through `te()` (bn: `validation.*`).
 */
const optional = z.string().trim().max(255, 'Keep this under 255 characters');
const money = z
  .string()
  .trim()
  .refine((v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), 'Enter 0 or a positive amount');

export const clientFormSchema = (isEdit: boolean) =>
  z
    .object({
      customerName: z.string().trim().min(1, 'Customer name is required').max(255, 'Keep this under 255 characters'),
      customerCode: optional,
      contactPerson: z.string().trim().min(1, 'Contact person is required').max(255, 'Keep this under 255 characters'),
      email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email'),
      mobileNumber: z.string().trim().min(1, 'Mobile number is required').max(32, 'Keep this under 32 characters'),
      phoneNumber: z.string().trim().max(32, 'Keep this under 32 characters'),
      popStatus: z.enum(['Active', 'Inactive']),
      referenceBy: optional,
      address: z.string().trim().max(1000, 'Keep this under 1000 characters'),
      nttnInfo: optional,
      scrId: optional,
      activationDate: isEdit ? z.string() : z.string().min(1, 'Activation date is required'),
      popName: optional,
      username: z.string().trim().min(1, 'Username is required').max(64, 'Keep this under 64 characters'),
      password: isEdit ? z.string() : z.string().min(1, 'Password is required'),
      confirmPassword: z.string(),
      ips: z.string().trim().max(2000, 'Keep this under 2000 characters'),
      vlans: z.array(z.object({ name: z.string(), ip: z.string() })),
    })
    .refine((v) => !v.password || v.password === v.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Password and Confirm Password do not match',
    });

export type ClientFormValues = z.infer<ReturnType<typeof clientFormSchema>>;

export const billHeaderSchema = z.object({
  providerId: z.string().min(1, 'Select a provider'),
  invoiceNumber: optional,
  billingDate: z.string().min(1, 'Billing date is required'),
  paymentStatus: z.enum(['Paid', 'Due']),
  discount: money,
  paidNumber: money,
  paymentMethod: z.string(),
  paidBy: optional,
  receivedBy: optional,
  remarks: z.string().max(1000, 'Keep this under 1000 characters'),
});

export type BillHeaderValues = z.infer<typeof billHeaderSchema>;

export const invoiceHeaderSchema = z.object({
  clientId: z.string().min(1, 'Select a client'),
  requisitionDate: z.string().min(1, 'Invoice date is required'),
  deadline: z.string(),
  remarks: z.string().max(1000, 'Keep this under 1000 characters'),
});

export type InvoiceHeaderValues = z.infer<typeof invoiceHeaderSchema>;

/* ------------------------------------------------- catalogue + payment dialogs */

const filled = (message: string) => z.string().refine((v) => v.trim().length > 0, message);
/** Name fields: required, at least 3 characters (the old `minLength={3}`). */
const name3 = (message: string) =>
  filled(message).refine((v) => v.trim() === '' || v.trim().length >= 3, 'Use at least 3 characters');

export const categoryFormSchema = z.object({
  parentId: z.string(),
  name: name3('Name is required'),
  status: z.enum(['active', 'inactive']),
  shortDescription: z.string(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const itemFormSchema = z.object({
  itemName: name3('Item name is required'),
  categoryId: z.string().min(1, 'Select a category'),
  /** '' = no sub-category. */
  subcategoryIndex: z.string(),
  status: z.enum(['active', 'inactive']),
  unitPrice: money,
  vat: money.refine((v) => v === '' || Number(v) <= 100, 'VAT must be between 0 and 100'),
  description: z.string().max(500, 'Keep this under 500 characters'),
});

export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const providerFormSchema = z.object({
  companyName: filled('Company name is required'),
  contactPerson: filled('Contact person is required'),
  email: filled('Email is required').refine((v) => v.trim() === '' || z.email().safeParse(v.trim()).success, 'Enter a valid email'),
  mobileNumber: filled('Mobile number is required'),
  phoneNumber: z.string(),
  website: z.string(),
  facebookUrl: z.string(),
  skypeId: z.string(),
  address: z.string(),
});

export type ProviderFormValues = z.infer<typeof providerFormSchema>;

export const paymentFormSchema = z.object({
  receivedAmount: filled('Enter the received amount').refine(
    (v) => Number.isFinite(Number(v)) && Number(v) >= 0,
    'Enter 0 or a positive amount',
  ),
  discount: money,
  vatAmount: money,
  paymentDate: z.string(),
  paymentMethod: z.string(),
  paidBy: z.string(),
  receivedBy: z.string(),
  description: z.string(),
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
