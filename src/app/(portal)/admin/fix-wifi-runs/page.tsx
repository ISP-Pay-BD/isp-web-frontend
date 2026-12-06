import type { Metadata } from 'next';
import { FixWifiRunsPage } from '@/features/admin/support-assist/pages/FixWifiRunsPage';

export const metadata: Metadata = {
  title: 'Fix my Wi-Fi checks',
  description: 'Customer self-checks, the fixes they tried and their feedback',
};

export default function Page() {
  return <FixWifiRunsPage />;
}
