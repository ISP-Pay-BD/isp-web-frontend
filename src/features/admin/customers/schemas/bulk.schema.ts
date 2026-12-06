import { z } from 'zod';

/** Transfer target value meaning "back to the admin" (PHP `transfer_to_admin=1`). */
export const TRANSFER_TO_ADMIN = 'admin';

/** Bulk "Transfer to POP / Admin" — PHP `Customer::transfer` (reseller_id or transfer_to_admin + package_id). */
export const transferCustomersSchema = z.object({
  target: z.string().min(1, 'Select a transfer target'),
  packageId: z.string().min(1, 'Select a package'),
});
export type TransferCustomersValues = z.infer<typeof transferCustomersSchema>;

/** POP id for the API, or `null` when the customers go back to the admin. */
export function transferPopId(target: string): string | null {
  return target === TRANSFER_TO_ADMIN ? null : target;
}

/** Bulk voice SMS — PHP `VoiceSms::create` (`voice_msg_id` + `send_to` ids). */
export const voiceSmsSchema = z.object({
  templateId: z.string().min(1, 'Select a voice template'),
});
export type VoiceSmsValues = z.infer<typeof voiceSmsSchema>;
