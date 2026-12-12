import type { Metadata } from 'next';
import { WhatsAppMessageLogPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Message Log | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppMessageLogPage />;
}
