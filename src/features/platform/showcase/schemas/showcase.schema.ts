import { z } from 'zod';

/**
 * Client-side rules of the product-showcase section dialog. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative. Values stay strings; the dialog converts
 * the sort order exactly as before (`Number(sort_order) || 0`).
 */
export const showcaseFormSchema = z.object({
  name: z
    .string()
    .refine((v) => v.trim() !== '', 'Name is required')
    .refine((v) => v.trim().length >= 2, 'Name must be at least 2 characters'),
  target: z.enum(['website', 'mobile']),
  bullets: z.string(),
  sort_order: z
    .string()
    .refine(
      (v) => v.trim() === '' || (Number.isInteger(Number(v)) && Number(v) >= 0),
      'Enter a whole number of 0 or more',
    ),
  status: z.enum(['active', 'inactive']),
});

export type ShowcaseFormValues = z.infer<typeof showcaseFormSchema>;
