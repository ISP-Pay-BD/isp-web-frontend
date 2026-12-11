import type { Metadata } from 'next';
import { CustomerSubscriptionPage } from '@/features/admin/customer-billing/pages/CustomerSubscriptionPage';

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Customer Subscription | Admin',
  description: 'Recharge, daily bill and multi-month billing for a customer',
};

export default async function CustomerSubscriptionRoute({ params }: Props) {
  const { id } = await params;
  return <CustomerSubscriptionPage id={id} />;
}
