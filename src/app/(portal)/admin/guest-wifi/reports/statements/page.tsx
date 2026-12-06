import { GuestStatementsPage } from '@/features/admin/guest-reports/pages/GuestStatementsPage';

export const metadata = {
  title: 'Guest Wi-Fi owner statements',
  description: 'Monthly PDF statements for spot owners',
};

export default function Page() {
  return <GuestStatementsPage />;
}
