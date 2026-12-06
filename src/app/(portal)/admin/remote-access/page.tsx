import { RemoteAccessPage } from '@/features/admin/remote-access/pages/RemoteAccessPage';

export const metadata = {
  title: 'Remote access',
  description: "Open a customer's home router for 30 minutes with a 6-digit code",
};

export default function Page() {
  return <RemoteAccessPage />;
}
