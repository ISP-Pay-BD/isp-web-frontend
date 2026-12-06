import type { Metadata } from 'next';
import { FirmwarePage } from '@/features/admin/network-control/pages/FirmwarePage';

export const metadata: Metadata = {
  title: 'Firmware rollout',
  description: 'Upgrade router firmware in batches with auto-pause on failures',
};

export default function Page() {
  return <FirmwarePage />;
}
