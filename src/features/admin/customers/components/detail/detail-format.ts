import type { useCustomerActions } from '../../hooks/use-customers';

export type CustomerActions = ReturnType<typeof useCustomerActions>;

export const dash = (v: string | undefined | null) => (v ? v : '—');
export const ymd = (v: string | null | undefined) => (v ? v.slice(0, 10) : '—');

export const formatBw = (mb: number) =>
  mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
