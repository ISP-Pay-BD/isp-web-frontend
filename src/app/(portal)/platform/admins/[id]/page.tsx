import type { Metadata } from 'next';
import { AdminDetailsPage } from '@/features/platform/admins';

export const metadata: Metadata = { title: 'Admin Details | ISP Pay BD Platform' };

export default function Page() {
  return <AdminDetailsPage />;
}
