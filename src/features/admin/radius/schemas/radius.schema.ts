import { z } from 'zod';

const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const host = /^[A-Za-z0-9.-]{3,128}$/;
/** MikroTik rate token: whole number with an optional k / M / G suffix (backend `valid_rate_limit`). */
const rate = /^\d+[kKMG]?$/;

/** Mirrors backend CreateNasRequest / UpdateNasRequest (`modules/radius/domain.rs`). */
export const nasSchema = (editing: boolean) =>
  z.object({
    routerId: z.string(),
    nasname: z.string().trim().regex(ipv4, 'Enter the IPv4 address the router sends RADIUS from'),
    shortname: z.string().trim().max(32, 'Keep it under 32 characters'),
    secret: editing
      ? z
          .string()
          .refine(
            (s) => s === '' || (s.length >= 6 && s.length <= 60),
            'Use 6–60 characters, or leave empty to keep it',
          )
      : z.string().min(6, 'Use at least 6 characters').max(60, 'Keep it under 60 characters'),
    coaPort: z
      .number({ message: 'Enter a port' })
      .int()
      .min(1, 'Port 1–65535')
      .max(65535, 'Port 1–65535'),
    description: z.string().trim().max(200, 'Keep it under 200 characters'),
    status: z.enum(['active', 'disabled']),
  });

export type NasFormValues = z.infer<ReturnType<typeof nasSchema>>;

export const radiusSettingsSchema = z
  .object({
    enabled: z.boolean(),
    serverHost: z.string().trim(),
    authPort: z
      .number({ message: 'Enter a port' })
      .int()
      .min(1, 'Port 1–65535')
      .max(65535, 'Port 1–65535'),
    acctPort: z
      .number({ message: 'Enter a port' })
      .int()
      .min(1, 'Port 1–65535')
      .max(65535, 'Port 1–65535'),
    expiredAction: z.enum(['reject', 'pool']),
    expiredPool: z.string().trim().max(64, 'Keep it under 64 characters'),
    simultaneousUse: z
      .number({ message: 'Enter a number' })
      .int()
      .min(0, '0 = unlimited')
      .max(50, 'At most 50'),
    interimInterval: z
      .number({ message: 'Enter seconds' })
      .int()
      .min(60, 'At least 60 seconds')
      .max(3600, 'At most 3600 seconds'),
  })
  .superRefine((v, ctx) => {
    if (v.enabled && !host.test(v.serverHost)) {
      ctx.addIssue({
        code: 'custom',
        path: ['serverHost'],
        message: 'Enter the RADIUS server IP or host name',
      });
    }
    if (v.expiredAction === 'pool' && v.expiredPool === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['expiredPool'],
        message: 'Name the router IP pool for expired users',
      });
    }
  });

export type RadiusSettingsValues = z.infer<typeof radiusSettingsSchema>;

export const speedSchema = z.object({
  upload: z.string().trim().regex(rate, 'Like 10M or 512k'),
  download: z.string().trim().regex(rate, 'Like 20M or 1M'),
  /** 0 = until changed again. */
  minutes: z
    .number({ message: 'Enter minutes' })
    .int()
    .min(0, 'At least 0')
    .max(43200, 'At most 30 days'),
  reason: z.string().trim().max(64, 'Keep it under 64 characters'),
});

export type SpeedFormValues = z.infer<typeof speedSchema>;
