import { z } from 'zod';

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

export const isIpv4 = (v: string) => IPV4.test(v.trim());

/** Per-router captive portal overrides (PHP Routers::update `captive_portal_*`); empty = inherit. */
export const captiveSettingsSchema = z.object({
  captive_portal_enabled: z.enum(['inherit', 'yes', 'no']),
  captive_portal_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Enter a full http(s) URL'),
  captive_portal_proxy_port: z
    .number()
    .int()
    .min(1, 'Port must be 1–65535')
    .max(65535, 'Port must be 1–65535')
    .nullable(),
  captive_portal_allowed_domains: z.string().trim().max(4000),
  captive_portal_dns_ip: z
    .string()
    .trim()
    .refine((v) => v === '' || isIpv4(v), 'Enter an IPv4 address'),
});

export type CaptiveForm = z.infer<typeof captiveSettingsSchema>;
