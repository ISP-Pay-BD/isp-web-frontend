import { GuestPricingPage } from '@/features/admin/guest-payments/pages/GuestPricingPage';

export const metadata = {
  title: 'Guest Wi-Fi pricing',
  description: "Busy-hour and quiet-hour prices for guest passes",
};

export default function Page() {
  return <GuestPricingPage />;
}
