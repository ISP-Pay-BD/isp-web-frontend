import type { Metadata } from 'next';
import { CustomerPaymentsPage } from '@/features/admin/customer-payments';

export const metadata: Metadata = { title: 'Customers Payment | ISP Pay BD Platform' };

export default function Page() {
  return <CustomerPaymentsPage />;
}
