import { RadiusAuthLogPage } from '@/features/admin/radius/pages/RadiusAuthLogPage';

export const metadata = { title: 'RADIUS auth log', description: 'RADIUS login attempts' };

export default function Page() {
  return <RadiusAuthLogPage />;
}
