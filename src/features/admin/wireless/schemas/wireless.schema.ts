import { z } from 'zod';

const coord = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max),
      'Enter a valid coordinate',
    );

const mac = /^([0-9A-Fa-f]{2}[:-]?){5}[0-9A-Fa-f]{2}$/;
/** MikroTik `up/down` rate, whole numbers with optional k/M/G (backend `rate_ok`). */
const rate = /^\d+[kKMG]?\/\d+[kKMG]?$/;
const time = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Mirrors backend SiteRequest. */
export const siteSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters')
    .max(128, 'Keep it under 128 characters'),
  controllerRouterId: z.string(),
  controllerKind: z.enum(['capsman_v7', 'capsman_v6']),
  address: z.string().trim().max(255, 'Keep it under 255 characters'),
  latitude: coord(-90, 90),
  longitude: coord(-180, 180),
  alertPhone: z.string().trim().max(32, 'Keep it under 32 characters'),
  status: z.enum(['active', 'paused']),
});
export type SiteFormValues = z.infer<typeof siteSchema>;

/** Mirrors backend ApRequest. */
export const apSchema = z.object({
  siteId: z.string().min(1, 'Pick a site'),
  name: z.string().trim().min(1, 'Enter a name').max(128, 'Keep it under 128 characters'),
  macAddress: z.string().trim().regex(mac, 'Enter a MAC like AA:BB:CC:DD:EE:FF'),
  environment: z.enum(['indoor', 'outdoor']),
  latitude: coord(-90, 90),
  longitude: coord(-180, 180),
  notes: z.string().trim().max(255, 'Keep it under 255 characters'),
});
export type ApFormValues = z.infer<typeof apSchema>;

/** Mirrors backend SsidRequest + `ssid_values` checks. */
export const ssidSchema = (editing: boolean, passphraseStored: boolean) =>
  z
    .object({
      siteId: z.string().min(1, 'Pick a site'),
      ssid: z
        .string()
        .trim()
        .min(1, 'Enter the network name')
        .max(32, 'Keep it under 32 characters'),
      security: z.enum(['open', 'wpa2', 'wpa3']),
      passphrase: z.string(),
      band: z.enum(['2ghz', '5ghz', 'both']),
      vlanId: z
        .string()
        .trim()
        .refine((v) => v === '' || (/^\d+$/.test(v) && +v >= 1 && +v <= 4094), 'VLAN 1–4094'),
      isGuest: z.boolean(),
      hidden: z.boolean(),
      clientIsolation: z.boolean(),
      maxClients: z
        .string()
        .trim()
        .refine((v) => v === '' || (/^\d+$/.test(v) && +v >= 1 && +v <= 1000), 'Use 1–1000'),
      rateLimit: z
        .string()
        .trim()
        .refine((v) => v === '' || rate.test(v), 'Use upload/download like 5M/10M'),
      scheduleEnabled: z.boolean(),
      scheduleDays: z.array(z.string()),
      scheduleFrom: z.string(),
      scheduleTo: z.string(),
      enabled: z.boolean(),
    })
    .superRefine((v, ctx) => {
      if (v.security !== 'open') {
        const p = v.passphrase;
        if (
          (p === '' && !(editing && passphraseStored)) ||
          (p !== '' && (p.length < 8 || p.length > 63))
        ) {
          ctx.addIssue({ code: 'custom', path: ['passphrase'], message: 'Use 8–63 characters' });
        }
      }
      if (v.scheduleEnabled) {
        if (!time.test(v.scheduleFrom))
          ctx.addIssue({ code: 'custom', path: ['scheduleFrom'], message: 'Enter a time' });
        if (!time.test(v.scheduleTo))
          ctx.addIssue({ code: 'custom', path: ['scheduleTo'], message: 'Enter a time' });
        if (v.scheduleFrom && v.scheduleFrom === v.scheduleTo)
          ctx.addIssue({
            code: 'custom',
            path: ['scheduleTo'],
            message: 'Start and end must differ',
          });
      }
    });
export type SsidFormValues = z.infer<ReturnType<typeof ssidSchema>>;
