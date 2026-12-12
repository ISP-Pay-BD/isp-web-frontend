import type { Metadata } from 'next';
import { WhatsAppInboxPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Inbox | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppInboxPage />;
}
