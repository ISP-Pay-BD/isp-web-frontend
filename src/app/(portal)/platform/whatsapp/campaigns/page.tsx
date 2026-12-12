import type { Metadata } from 'next';
import { WhatsAppCampaignsPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Campaigns | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppCampaignsPage />;
}
