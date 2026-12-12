import type { Metadata } from 'next';
import { WhatsAppOptInsPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Opt-ins | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppOptInsPage />;
}
