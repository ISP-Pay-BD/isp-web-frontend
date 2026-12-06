import { z } from 'zod';

/**
 * Client-side rules of the System Settings forms. English messages, rendered through `te()`
 * (bn: `validation.*`); the backend stays authoritative. No transforms: the forms trim/filter exactly
 * as they did before, so payloads are unchanged.
 */
const atMost = (n: number) =>
  z.string().refine((v) => v.length <= n, `Keep this under ${n} characters`);

function isUrl(v: string): boolean {
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------- generic settings section */

/** The parts of a `FieldDef` the rules depend on. */
export interface SettingsFieldRule {
  key: string;
  type?: string;
  required?: boolean;
}

/** One string per field: `required` fields must be filled, `url` fields must hold a URL when filled. */
export const settingsSectionSchema = (fields: SettingsFieldRule[]) =>
  z.object(
    Object.fromEntries(
      fields.map((f) => {
        let rule = z.string();
        if (f.required) rule = rule.refine((v) => v.trim() !== '', 'This field is required');
        if (f.type === 'url')
          rule = rule.refine((v) => v.trim() === '' || isUrl(v.trim()), 'Enter a valid URL');
        return [f.key, rule];
      }),
    ),
  );

export type SettingsSectionFormValues = Record<string, string>;

/* ------------------------------------------------------- login portal copy */

/** Limits mirror PHP `sanitizePortalConfigInput` (and the inputs' `maxLength`). */
export const loginPortalSchema = z.object({
  artwork_style: z.enum(['globe', 'topology', 'minimal']),
  headline: atMost(120),
  highlight_word: atMost(60),
  subtitle: atMost(320),
  // `icon` may be absent in stored JSON; the form falls back to 'fa-check' on save.
  features: z.array(z.object({ icon: z.string().nullish(), text: atMost(140) })),
  // Extra keys on a stored trust item are kept, as the form always did.
  trust_items: z.array(z.object({ value: atMost(40), label: atMost(40) }).loose()),
  login_heading: atMost(80),
  login_subheading: atMost(140),
});

export type LoginPortalFormValues = z.infer<typeof loginPortalSchema>;
