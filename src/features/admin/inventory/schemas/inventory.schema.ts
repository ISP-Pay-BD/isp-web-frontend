import { z } from 'zod';
import { num } from '@/lib/api/case';

/**
 * Client-side rules of the inventory dialogs (categories, items, locations, units, stock movement).
 * Messages are English and rendered through `te()` (bn: `validation.*`); the backend stays authoritative.
 * No schema transforms: the dialogs trim / convert exactly as they did before, so payloads are unchanged.
 */
const filled = (message: string) => z.string().refine((v) => v.trim() !== '', message);
const max = (n: number) => (v: string) => v.trim().length <= n;
const MAX_255 = 'Keep this under 255 characters';
/** Empty, or a number ≥ 0 (same parsing as `num()`). */
const nonNegativeOrEmpty = z.string().refine((v) => v.trim() === '' || num(v, -1) >= 0, 'Enter 0 or a positive amount');

/* ------------------------------------------------------------- stock movement */

export const STOCK_MOVEMENT_TYPES = ['in', 'out', 'adjust', 'transfer'] as const;

export const stockMovementSchema = z
  .object({
    type: z.enum(STOCK_MOVEMENT_TYPES),
    itemId: z.string().min(1, 'Select an item'),
    locationId: z.string().min(1, 'Select a store location'),
    toLocationId: z.string(),
    quantity: z.string(),
    unitCost: z.string(),
    reference: z.string().refine(max(255), MAX_255),
    note: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'transfer') {
      if (!v.toLocationId) ctx.addIssue({ code: 'custom', path: ['toLocationId'], message: 'Select the destination location' });
      else if (v.toLocationId === v.locationId)
        ctx.addIssue({ code: 'custom', path: ['toLocationId'], message: 'Destination must differ from the source' });
    }
    // Unit cost is only sent (and shown) for stock in.
    if (v.type === 'in' && v.unitCost.trim() !== '' && !(num(v.unitCost, -1) >= 0)) {
      ctx.addIssue({ code: 'custom', path: ['unitCost'], message: 'Enter 0 or a positive amount' });
    }
    const qty = num(v.quantity, NaN);
    if (!Number.isFinite(qty) || (v.type === 'adjust' ? qty < 0 : qty <= 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: v.type === 'adjust' ? 'Enter the counted quantity (0 or more)' : 'Quantity must be greater than 0',
      });
    }
  });

export type StockMovementValues = z.infer<typeof stockMovementSchema>;

/* ------------------------------------------------------------------ categories */

export const categoryFormSchema = z.object({
  name: z
    .string()
    .refine((v) => v.trim().length >= 3, 'Name must be at least 3 characters')
    .refine(max(255), MAX_255),
  status: z.string(),
  shortDescription: z.string().refine(max(1000), 'Keep this under 1000 characters'),
  parentId: z.string(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

/* ----------------------------------------------------------------------- items */

export const itemFormSchema = z.object({
  itemName: z
    .string()
    .refine((v) => v.trim().length >= 3, 'Item name must be at least 3 characters')
    .refine(max(255), MAX_255),
  categoryId: z.string().min(1, 'Select a category'),
  subIndex: z.string(),
  price: nonNegativeOrEmpty,
  vat: z.string().refine((v) => v === '' || !(num(v, -1) < 0 || num(v) > 100), 'VAT must be between 0 and 100'),
  status: z.string(),
  description: z.string().refine(max(500), 'Keep this under 500 characters'),
});

export type ItemFormValues = z.infer<typeof itemFormSchema>;

/* ------------------------------------------------------------------- locations */

export const locationFormSchema = z.object({
  locationName: filled('Location name is required').refine(max(255), MAX_255),
  shortValue: filled('Short code is required').refine(max(255), MAX_255),
});

export type LocationFormValues = z.infer<typeof locationFormSchema>;

/* ----------------------------------------------------------------------- units */

export const unitFormSchema = z.object({
  name: filled('Unit name is required').refine(max(255), MAX_255),
});

export type UnitFormValues = z.infer<typeof unitFormSchema>;
