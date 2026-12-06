import { GuestSpotMapPage } from '@/features/admin/guest-reports/pages/GuestSpotMapPage';

export const metadata = {
  title: 'Guest Wi-Fi spot map',
  description: 'Guest spots on a map with status, guests online and sales',
};

export default function Page() {
  return <GuestSpotMapPage />;
}
