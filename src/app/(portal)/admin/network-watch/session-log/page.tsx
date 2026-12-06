import { SessionLogPage } from '@/features/admin/network-watch/pages/SessionLogPage';

export const metadata = {
  title: 'Connection log',
  description: 'BTRC connection log search and export',
};

export default function Page() {
  return <SessionLogPage />;
}
