import { ProfilePage } from '@/features/admin/profile';

export const metadata = { title: 'Change Password', description: 'Update your account password and security settings' };

export default function AdminChangePasswordRoute() {
  return <ProfilePage />;
}
