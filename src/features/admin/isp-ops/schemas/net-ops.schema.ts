import { z } from 'zod';
import type { BillingCustomerOption } from '../hooks/use-billing-config';
import type { CustomerOption } from '../hooks/use-network-ops';

/**
 * Client-side rules of the isp-ops dialogs (Deposits, VPN, NOC, ACS). English messages, rendered
 * through `te()` (bn: `validation.*`); the backend stays authoritative.
 */
const PPP_TYPES = ['l2tp', 'pptp', 'sstp', 'ovpn'] as const;
const VPN_TYPE_VALUES = ['l2tp', 'pptp', 'sstp', 'ovpn', 'wireguard', 'ipsec'] as const;
const customerOption = z.custom<CustomerOption | null>((v) => v === null || (typeof v === 'object' && v !== null && 'id' in v));

/* ------------------------------------------------------------- deposits */

export const depositFormSchema = (opts: { isNew: boolean; today: string }) =>
  z
    .object({
      customer: z.custom<BillingCustomerOption | null>((v) => v === null || (typeof v === 'object' && v !== null && 'id' in v)),
      amount: z
        .string()
        .trim()
        .min(1, 'Enter the amount')
        .refine((v) => Number.isFinite(Number(v)) && Number(v) >= 0.01, 'Amount must be at least 0.01'),
      method: z.string().min(1, 'Choose how the deposit was received'),
      receivedAt: z
        .string()
        .min(1, 'Enter the received date')
        .refine((v) => v <= opts.today, 'The received date cannot be in the future'),
      note: z.string().max(255, 'Keep this under 255 characters'),
    })
    .refine((v) => !opts.isNew || v.customer !== null, { path: ['customer'], message: 'Choose a customer' });

export type DepositFormValues = z.infer<ReturnType<typeof depositFormSchema>>;

/* ------------------------------------------------------------------ VPN */

export const vpnFormSchema = (opts: { isEdit: boolean }) =>
  z
    .object({
      vpnType: z.enum(VPN_TYPE_VALUES),
      username: z.string().trim().min(1, 'Username is required').max(64, 'Keep this under 64 characters'),
      password: z.string().max(128, 'Keep this under 128 characters'),
      routerId: z.string(),
      customer: customerOption,
      assignedIp: z.string().trim().max(64, 'Keep this under 64 characters'),
      profile: z.string().trim().max(64, 'Keep this under 64 characters'),
      notes: z.string().max(1000, 'Keep this under 1000 characters'),
    })
    .refine((v) => opts.isEdit || !(PPP_TYPES as readonly string[]).includes(v.vpnType) || v.password.length > 0, {
      path: ['password'],
      message: 'Password is required',
    });

export type VpnFormValues = z.infer<ReturnType<typeof vpnFormSchema>>;

export function isPppType(type: string): boolean {
  return (PPP_TYPES as readonly string[]).includes(type);
}

/* ------------------------------------------------------------------ NOC */

export const nocFormSchema = z
  .object({
    kind: z.enum(['incident', 'maintenance']),
    title: z.string().trim().min(1, 'Title is required').max(255, 'Keep this under 255 characters'),
    description: z.string().max(5000, 'Keep this under 5000 characters'),
    severity: z.enum(['minor', 'major', 'critical']),
    status: z.string().min(1, 'Choose a status'),
    routerIds: z.array(z.string()),
    areaIds: z.array(z.string()),
    startsAt: z.string(),
    endsAt: z.string(),
  })
  .refine((v) => v.kind !== 'maintenance' || v.startsAt !== '', { path: ['startsAt'], message: 'Start time is required' })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt, { path: ['endsAt'], message: 'End time cannot be before the start time' });

export type NocFormValues = z.infer<typeof nocFormSchema>;

/* ------------------------------------------------------------------ ACS */

export const acsDeviceSchema = z.object({
  serial: z.string().trim().min(1, 'Serial number is required').max(128, 'Keep this under 128 characters'),
  manufacturer: z.string().trim().max(128, 'Keep this under 128 characters'),
  model: z.string().trim().max(128, 'Keep this under 128 characters'),
  firmware: z.string().trim().max(128, 'Keep this under 128 characters'),
  macAddress: z.string().trim().max(32, 'Keep this under 32 characters'),
  customer: customerOption,
  notes: z.string().max(1000, 'Keep this under 1000 characters'),
});

export type AcsDeviceValues = z.infer<typeof acsDeviceSchema>;
