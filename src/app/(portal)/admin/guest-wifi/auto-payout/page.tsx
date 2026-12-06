import { GuestAutoPayoutPage } from '@/features/admin/guest-payments/pages/GuestAutoPayoutPage';

export const metadata = {
  title: 'Automatic bKash payouts',
  description: "Send spot owners' earnings by bKash automatically",
};

export default function Page() {
  return <GuestAutoPayoutPage />;
}
