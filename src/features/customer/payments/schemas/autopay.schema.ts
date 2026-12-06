import { z } from 'zod';

/**
 * Client-side rules of the customer auto-pay preference (PUT /v1/customer/autopay). English messages,
 * rendered through `te()` (bn: `validation.*`). Values stay strings; the page converts on submit.
 */
export const autoPaySchema = (opts: { notifyDaysMax: number; gatewaySlugs: string[] }) =>
  z
    .object({
      enabled: z.boolean(),
      preferredGateway: z.string().nullable(),
      notifyDaysBefore: z.string().refine((v) => {
        const n = v.trim() === '' ? NaN : Number(v);
        return Number.isInteger(n) && n >= 0 && n <= opts.notifyDaysMax;
      }, 'Enter a valid number of days'),
    })
    // Auto-pay needs a gateway the provider still offers.
    .superRefine((v, ctx) => {
      if (!v.enabled) return;
      if (!v.preferredGateway) {
        ctx.addIssue({ code: 'custom', path: ['preferredGateway'], message: 'Choose a gateway' });
      } else if (!opts.gatewaySlugs.includes(v.preferredGateway)) {
        ctx.addIssue({ code: 'custom', path: ['preferredGateway'], message: 'Your provider no longer offers this gateway. Choose another one.' });
      }
    });

export type AutoPayFormValues = z.infer<ReturnType<typeof autoPaySchema>>;
