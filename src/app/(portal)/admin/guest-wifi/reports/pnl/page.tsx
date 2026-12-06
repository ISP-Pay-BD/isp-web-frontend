import { GuestPnlPage } from '@/features/admin/guest-reports/pages/GuestPnlPage';

export const metadata = {
  title: 'Guest Wi-Fi spot profit and loss',
  description: 'Gross sales, gateway fees, owner share and ISP net per spot',
};

export default function Page() {
  return <GuestPnlPage />;
}
