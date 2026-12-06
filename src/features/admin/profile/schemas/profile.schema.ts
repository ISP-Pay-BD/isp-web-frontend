import { z } from 'zod';

/**
 * Client-side rules of the admin "My Profile" forms (update details, change password). Messages are English and
 * rendered through `te()` (bn: `validation.*`); the API stays authoritative. No transforms: payloads are unchanged.
 */

/** The editable part of `AdminProfile`; the page merges it back over the loaded profile before saving. */
export const profileDetailsSchema = z.object({
  name: z.string().refine((v) => v.trim() !== '', 'Name is required'),
  email: z.string().refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address'),
  mobile: z.string(),
  organizationName: z.string(),
  nationalId: z.string(),
  division: z.string(),
  district: z.string(),
  address: z.string(),
});

export type ProfileDetailsValues = z.infer<typeof profileDetailsSchema>;

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: z.string().min(1, 'Enter a new password').min(8, 'New password must be at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'New passwords do not match' });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
