import type { Metadata } from 'next';
import { PlatformWhatsAppPage } from '@/features/platform/whatsapp';

export const metadata: Metadata = { title: 'WhatsApp | ISP Pay BD Platform' };

// L7-8: the tenant WhatsApp screens answer 403 for the platform owner; the
// platform manages the shared WAHA server instead.
export default function Page() {
  return <PlatformWhatsAppPage />;
}
