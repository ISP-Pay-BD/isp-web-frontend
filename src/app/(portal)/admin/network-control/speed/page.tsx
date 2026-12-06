import type { Metadata } from 'next';
import { SpeedSchedulePage } from '@/features/admin/network-control/pages/SpeedSchedulePage';

export const metadata: Metadata = {
  title: 'Guest speed schedule',
  description: 'Weekly guest speed windows per spot',
};

export default function Page() {
  return <SpeedSchedulePage />;
}
