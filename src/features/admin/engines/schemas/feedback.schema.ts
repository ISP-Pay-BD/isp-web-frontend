import { z } from 'zod';

/** Longest comment the feedback endpoint accepts. */
export const FEEDBACK_COMMENT_MAX = 2000;

/**
 * Client-side rules of the customer CSAT feedback form. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative.
 */
export const feedbackFormSchema = z.object({
  /** 0 = not rated yet. */
  rating: z.number().int().refine((v) => v >= 1 && v <= 5, 'Choose a rating'),
  category: z.string().min(1, 'Choose a category'),
  comment: z.string().max(FEEDBACK_COMMENT_MAX, `Keep this under ${FEEDBACK_COMMENT_MAX} characters`),
});

export type FeedbackFormValues = z.infer<typeof feedbackFormSchema>;
