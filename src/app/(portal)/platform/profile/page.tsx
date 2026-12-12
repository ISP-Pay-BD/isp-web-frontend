import { ProfilePage } from '@/features/admin/profile';

export const metadata = { title: 'My Profile', description: 'Platform owner account profile and security' };

export default function PlatformProfileRoute() {
  return <ProfilePage />;
}
