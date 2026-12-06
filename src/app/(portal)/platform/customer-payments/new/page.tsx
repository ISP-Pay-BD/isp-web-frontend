import type { Metadata } from 'next';
import { NewCustomerPaymentPage } from '@/features/admin/customer-payments';

export const metadata: Metadata = { title: 'Record Payment | ISP Pay BD Platform' };

export default function Page() {
  return <NewCustomerPaymentPage />;
}
