import { z } from 'zod';

/** Add / rename an income or expense category. English messages, rendered through `te()` (bn: `validation.*`). */
export const ledgerCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(255, 'Keep this under 255 characters'),
});

export type LedgerCategoryValues = z.infer<typeof ledgerCategorySchema>;
