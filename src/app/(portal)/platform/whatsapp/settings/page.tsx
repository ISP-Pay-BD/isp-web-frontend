import type { Metadata } from 'next';
import { WhatsAppSettingsPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Settings | ISP Pay BD Platform' };

export default function Page() {
  return <WhatsAppSettingsPage />;
}
