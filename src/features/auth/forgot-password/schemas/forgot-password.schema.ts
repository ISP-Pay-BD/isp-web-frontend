import { z } from 'zod';

export const forgotPasswordSchema = z.object({
  // L1-36: email or phone number (phone-first customers get the link by SMS).
  email: z
    .string()
    .trim()
    .min(1, 'Email or phone is required')
    .refine(
      (v) => (v.includes('@') ? z.string().email().safeParse(v).success : /^[+\d][\d\s-]{5,}$/.test(v)),
      'Enter a valid email address or phone number',
    ),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
