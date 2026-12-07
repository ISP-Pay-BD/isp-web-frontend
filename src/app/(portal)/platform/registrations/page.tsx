import { RegistrationRequestsPage } from '@/features/platform/registrations';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ISP Registration Requests | ISP Pay BD Platform',
};

export default function Page() {
  return <RegistrationRequestsPage />;
}
