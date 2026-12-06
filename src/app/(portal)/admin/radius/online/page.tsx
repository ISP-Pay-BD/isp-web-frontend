import { RadiusSessionsPage } from '@/features/admin/radius/pages/RadiusSessionsPage';

export const metadata = { title: 'RADIUS online users', description: 'Users connected through RADIUS now' };

export default function Page() {
  return <RadiusSessionsPage mode="online" />;
}
