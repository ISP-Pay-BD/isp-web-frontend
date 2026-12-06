import type { Metadata } from 'next';
import { CustomerThemePage } from '@/features/customer/theme';

export const metadata: Metadata = { title: 'Theme Studio' };

export default function Page() {
  return <CustomerThemePage />;
}
