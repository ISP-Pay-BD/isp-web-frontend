import { z } from 'zod';

/**
 * Client-side rules of the marketplace plugin dialog. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative. Values stay strings; the dialog converts
 * the price exactly as before (`Number(price) || 0`).
 */
export const pluginFormSchema = z.object({
  name: z.string().refine((v) => v.trim() !== '', 'Plugin name is required'),
  slug: z.string(),
  category: z.string(),
  description: z.string(),
  price: z
    .string()
    .refine(
      (v) => v.trim() === '' || (Number.isFinite(Number(v)) && Number(v) >= 0),
      'Enter a valid price',
    ),
  price_type: z.string(),
  billing_cycle: z.string(),
  image: z.string(),
  published: z.boolean(),
});

export type PluginFormValues = z.infer<typeof pluginFormSchema>;
