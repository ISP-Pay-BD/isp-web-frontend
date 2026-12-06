import type { Metadata } from 'next';
import { WhatsAppTemplatesPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Templates | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppTemplatesPage />;
}
