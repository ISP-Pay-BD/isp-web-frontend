import { GuestHeatmapPage } from '@/features/admin/guest-reports/pages/GuestHeatmapPage';

export const metadata = {
  title: 'Guest Wi-Fi busy hours',
  description: 'Guest purchases and sessions by weekday and hour',
};

export default function Page() {
  return <GuestHeatmapPage />;
}
