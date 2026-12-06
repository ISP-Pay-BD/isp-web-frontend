import { IncidentsPage } from '@/features/admin/network-watch/pages/IncidentsPage';

export const metadata = {
  title: 'Down alerts',
  description: 'Guest spots, Wi-Fi APs and routers that went down',
};

export default function Page() {
  return <IncidentsPage />;
}
