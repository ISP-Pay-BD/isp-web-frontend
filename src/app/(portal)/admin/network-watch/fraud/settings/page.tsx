import { FraudSettingsPage } from '@/features/admin/network-watch/pages/FraudSettingsPage';

export const metadata = {
  title: 'Fraud rules',
  description: 'Thresholds for the guest Wi-Fi fraud rules',
};

export default function Page() {
  return <FraudSettingsPage />;
}
