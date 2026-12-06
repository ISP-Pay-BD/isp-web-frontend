import type { Metadata } from 'next';
import { EditCustomerPaymentPage } from '@/features/admin/customer-payments';

export const metadata: Metadata = {
  title: 'Edit Payment | Admin',
  description: 'Edit a customer payment',
};

export default function EditCustomerPaymentRoute() {
  return <EditCustomerPaymentPage />;
}
