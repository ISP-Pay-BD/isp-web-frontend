import { z } from 'zod';

/**
 * Client-side rules of the corporate-queue import dialog. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative.
 */
export const corporateImportSchema = z.object({
  /** Only sent when a single queue is imported. */
  customerName: z.string().max(100, 'Keep this under 100 characters'),
  packageId: z.string().min(1, 'Select a package'),
  areaId: z.string().min(1, 'Select an area'),
});

export type CorporateImportValues = z.infer<typeof corporateImportSchema>;
