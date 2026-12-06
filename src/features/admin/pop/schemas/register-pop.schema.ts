import { z } from 'zod';

/**
 * Client-side rules of the "Register New POP Reseller" dialog. Messages are English and rendered through `te()`
 * (bn: `validation.*`); PopController::create stays authoritative. No transforms: the payload is the form values.
 */
const filled = (message: string) => z.string().refine((v) => v.trim() !== '', message);
const isEmail = (v: string) => z.email().safeParse(v).success;

export const registerPopSchema = z
  .object({
    admin_name: filled('POP / owner name is required'),
    mobile: filled('Mobile is required'),
    email: filled('Email is required').refine((v) => v.trim() === '' || isEmail(v.trim()), 'Enter a valid email address'),
    password: filled('Password is required'),
    confirm_password: filled('Confirm the password'),
    division: z.string().min(1, 'Division is required'),
    district: filled('District is required'),
    upazilla: filled('Upazilla / thana is required'),
    address: filled('Address is required'),
    nationalid: filled('National ID is required'),
    customer_type: z.array(z.string()).min(1, 'Select at least one customer type'),
    billing_type: z.enum(['prepaid', 'postpaid']),
  })
  .refine((v) => !v.confirm_password || v.confirm_password === v.password, {
    path: ['confirm_password'],
    message: 'Passwords do not match',
  });

export type RegisterPopValues = z.infer<typeof registerPopSchema>;
