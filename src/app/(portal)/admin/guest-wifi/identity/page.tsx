import { GuestIdentityPage } from '@/features/admin/guest-experience/pages/GuestIdentityPage';

export const metadata = {
  title: 'Guest Wi-Fi identity',
  description: 'Guest identity checks and remembered devices',
};

export default function Page() {
  return <GuestIdentityPage />;
}
