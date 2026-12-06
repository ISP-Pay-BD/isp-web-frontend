import type { Metadata } from 'next';
import { ParentalAdminPage } from '@/features/admin/network-control/pages/ParentalAdminPage';

export const metadata: Metadata = {
  title: 'Parental control',
  description: "Home customers' parental control devices and rules",
};

export default function Page() {
  return <ParentalAdminPage />;
}
