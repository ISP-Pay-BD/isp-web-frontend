import { z } from 'zod';

/** Mirrors `ReviewsController::saveMyReview` (name + review comment required) and Rust `save_my_review`. */
export const customerReviewSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  role: z.string().trim().max(120),
  company: z.string().trim().max(160),
  quote: z.string().trim().min(10, 'Write at least 10 characters').max(1000, 'Keep the review under 1000 characters'),
  rating: z.number().int().min(1, 'Pick a rating').max(5),
});

export type CustomerReviewValues = z.infer<typeof customerReviewSchema>;
