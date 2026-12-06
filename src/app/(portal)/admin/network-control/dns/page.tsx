import type { Metadata } from 'next';
import { DnsFilterPage } from '@/features/admin/network-control/pages/DnsFilterPage';

export const metadata: Metadata = {
  title: 'DNS content filter',
  description: 'Filter profiles and their spots',
};

export default function Page() {
  return <DnsFilterPage />;
}
