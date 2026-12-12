import type { Metadata } from 'next';
import { PlatformWhatsAppPage } from '@/features/platform/whatsapp';
import { WhatsAppSettingsPage } from '@/features/admin/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp Settings | ISP Pay BD Platform' };

export default function Page() {
  return (
    <div className="space-y-8">
      <PlatformWhatsAppPage />
      <WhatsAppSettingsPage />
    </div>
  );
}
