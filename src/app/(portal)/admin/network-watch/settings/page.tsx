import { AlertSettingsPage } from '@/features/admin/network-watch/pages/AlertSettingsPage';

export const metadata = {
  title: 'Alert settings',
  description: 'Down-alert thresholds, channels and quiet hours',
};

export default function Page() {
  return <AlertSettingsPage />;
}
