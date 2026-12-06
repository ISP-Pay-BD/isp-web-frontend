import type { useCustomerActions } from '../../hooks/use-customers';

export type BulkModal =
  'delete' | 'sms' | 'router' | 'package' | 'accStatus' | 'recharge' | 'transfer' | 'voice' | null;

export type CustomerActions = ReturnType<typeof useCustomerActions>;

export const ymd = (value: string | null | undefined) => (value ? value.slice(0, 10) : '—');
/** id → label map for Select `items` (trigger shows the label, not the id). */
export const labels = (options: { id: string; name: string }[]) =>
  Object.fromEntries(options.map((o) => [o.id, o.name]));
