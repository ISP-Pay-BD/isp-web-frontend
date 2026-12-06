import type { Metadata } from 'next';
import { CustomerMoviesPage } from '@/features/customer/movies';

export const metadata: Metadata = { title: 'Live TV & Movies' };

export default function Page() {
  return <CustomerMoviesPage />;
}
