import { RadiusSessionsPage } from '@/features/admin/radius/pages/RadiusSessionsPage';

export const metadata = { title: 'RADIUS sessions', description: 'RADIUS session history' };

export default function Page() {
  return <RadiusSessionsPage mode="all" />;
}
