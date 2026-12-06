import type { Metadata } from 'next';
import { PosReceiptPage } from '@/features/admin/isp-ops';

export const metadata: Metadata = { title: 'POS receipt | ISP Pay BD Platform' };

export default function Page() {
  return <PosReceiptPage />;
}
