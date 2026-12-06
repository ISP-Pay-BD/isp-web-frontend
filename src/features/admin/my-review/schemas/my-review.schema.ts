import { z } from 'zod';

/**
 * Client-side rules of the staff "Review & Testimonial" form. Messages are English and rendered through `te()`
 * (bn: `validation.*`); the API stays authoritative. No transforms: the page trims before saving, as before.
 */
const filled = (message: string) => z.string().refine((v) => v.trim() !== '', message);

export const myReviewSchema = z.object({
  name: filled('Name is required'),
  role: z.string(),
  company: z.string(),
  quote: filled('Review text is required'),
  rating: z.number().int().min(1, 'Choose a rating from 1 to 5').max(5, 'Choose a rating from 1 to 5'),
});

export type MyReviewValues = z.infer<typeof myReviewSchema>;
