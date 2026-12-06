import type { Metadata } from 'next';
import { CustomerRemoteHelpPage } from '@/features/customer/support-assist/pages/CustomerRemoteHelpPage';

export const metadata: Metadata = {
  title: 'Remote help',
  description: 'See your remote router session and chat with support',
};

export default function Page() {
  return <CustomerRemoteHelpPage />;
}
