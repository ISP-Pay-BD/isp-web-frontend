'use client';

import { usePathname } from 'next/navigation';

/** Customer-payments pages are mounted under /admin and (for super_admin) /platform; links stay in the current portal. */
export function usePaymentsBasePath(): string {
  const pathname = usePathname() ?? '';
  return pathname.startsWith('/platform') ? '/platform/customer-payments' : '/admin/customer-payments';
}
