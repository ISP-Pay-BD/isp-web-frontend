import type { Metadata } from 'next';
import { CustomerReviewPage } from '@/features/customer/review';

export const metadata: Metadata = { title: 'Give Review' };

export default function Page() {
  return <CustomerReviewPage />;
}
