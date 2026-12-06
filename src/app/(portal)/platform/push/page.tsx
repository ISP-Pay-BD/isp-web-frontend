import type { Metadata } from 'next';
import { PushCampaignPage } from '@/features/admin/push/pages/PushCampaignPage';

export const metadata: Metadata = { title: 'Push Notifications | ISP Pay BD Platform' };

export default function Page() {
  return <PushCampaignPage />;
}
