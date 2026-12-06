import { z } from 'zod';

/**
 * Client-side rules of the CMS dialogs (blog posts, reviews, landing templates). English messages,
 * rendered through `te()` (bn: `validation.*`); the backend stays authoritative. No transforms: the
 * dialogs trim exactly as they did before, so payloads are unchanged.
 */
const filled = (message: string) => z.string().refine((v) => v.trim() !== '', message);
const atMost = (n: number) => (v: string) => v.trim().length <= n;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** What the browser's `type="number"` (step 1) used to enforce. */
const wholeNumberOrEmpty = z
  .string()
  .refine((v) => v.trim() === '' || Number.isInteger(Number(v)), 'Enter a whole number');

function isUrl(v: string): boolean {
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
}

/* ----------------------------------------------------------------- blog */

export const blogFormSchema = z.object({
  title: filled('Title is required')
    .refine((v) => v.trim().length >= 5, 'Title must be at least 5 characters')
    .refine(atMost(255), 'Keep this under 255 characters'),
  category: filled('Category is required'),
  author: z.string(),
  published_at: z.string(),
  thumbnail: z.string(),
  excerpt: z.string(),
  content: filled('Content is required'),
  is_featured: z.boolean(),
  status: z.boolean(),
});

export type BlogFormValues = z.infer<typeof blogFormSchema>;

/* --------------------------------------------------------------- review */

export const reviewFormSchema = z.object({
  name: filled('Name is required'),
  role: z.string(),
  company: z.string(),
  email: z
    .string()
    .refine((v) => v.trim() === '' || EMAIL.test(v.trim()), 'Enter a valid email address'),
  phone: z.string(),
  quote: filled('Review text is required'),
  rating: z.number(),
  sort_order: wholeNumberOrEmpty,
  is_active: z.boolean(),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

/* ------------------------------------------------------------- template */

export const TEMPLATE_PRICE_TYPES = ['Free', 'Paid', 'Premium'] as const;

export const templateFormSchema = z
  .object({
    title: filled('Template name is required')
      .refine((v) => v.trim().length >= 3, 'Name must be at least 3 characters')
      .refine(atMost(255), 'Keep this under 255 characters'),
    category: filled('Category is required'),
    technology: z.string(),
    demo_url: z.string().refine((v) => v.trim() === '' || isUrl(v.trim()), 'Enter a valid URL'),
    image: z.string(),
    price_type: z.enum(TEMPLATE_PRICE_TYPES),
    price: z.string(),
    sort_order: wholeNumberOrEmpty,
    description: z.string(),
    features: z.string(),
    is_featured: z.boolean(),
    status: z.boolean(),
  })
  .refine((v) => v.price_type === 'Free' || v.price.trim() === '' || Number(v.price) >= 0, {
    path: ['price'],
    message: 'Enter a valid price',
  });

export type TemplateFormValues = z.infer<typeof templateFormSchema>;
