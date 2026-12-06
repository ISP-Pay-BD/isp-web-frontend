import { GuestSubscriptionsPage } from '@/features/admin/guest-payments/pages/GuestSubscriptionsPage';

export const metadata = {
  title: 'Guest subscriptions',
  description: "Monthly passes valid at every hotspot",
};

export default function Page() {
  return <GuestSubscriptionsPage />;
}
