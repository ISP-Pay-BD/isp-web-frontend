import type { Metadata } from 'next';
import { GuestSpeedPage } from '@/features/customer/network-control/pages/GuestSpeedPage';

export const metadata: Metadata = {
  title: 'Guest speed schedule',
  description: 'The speed guests get on your shared Wi-Fi',
};

export default function Page() {
  return <GuestSpeedPage />;
}
