import type { Metadata } from 'next';
import { ParentalControlPage } from '@/features/customer/network-control/pages/ParentalControlPage';

export const metadata: Metadata = {
  title: 'Parental control',
  description: "Set internet off-times for your children's devices",
};

export default function Page() {
  return <ParentalControlPage />;
}
