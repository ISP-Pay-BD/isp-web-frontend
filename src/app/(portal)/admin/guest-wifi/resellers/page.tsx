import { GuestResellersPage } from '@/features/admin/guest-payments/pages/GuestResellersPage';

export const metadata = {
  title: 'Voucher resellers',
  description: "Shops that sell voucher cards and their commission",
};

export default function Page() {
  return <GuestResellersPage />;
}
