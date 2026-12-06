import type { Metadata } from 'next';
import { CustomerFixWifiPage } from '@/features/customer/support-assist/pages/CustomerFixWifiPage';

export const metadata: Metadata = {
  title: 'Fix my Wi-Fi',
  description: 'Check your connection and fix common problems in one tap',
};

export default function Page() {
  return <CustomerFixWifiPage />;
}
