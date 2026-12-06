import { FraudPage } from '@/features/admin/network-watch/pages/FraudPage';

export const metadata = {
  title: 'Guest Wi-Fi fraud',
  description: 'Fraud flags and the phone/device blocklist',
};

export default function Page() {
  return <FraudPage />;
}
