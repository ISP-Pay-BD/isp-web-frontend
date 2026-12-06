import type { Metadata } from 'next';
import { CustomerGuestWifiPage } from '@/features/customer/guest-wifi/pages/CustomerGuestWifiPage';

export const metadata: Metadata = {
  title: 'Guest Wi-Fi earnings',
  description: 'Share guest Wi-Fi from your router and earn from every pass',
};

export default function Page() {
  return <CustomerGuestWifiPage />;
}
