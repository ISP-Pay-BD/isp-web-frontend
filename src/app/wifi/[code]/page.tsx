import { Suspense } from 'react';
import type { Metadata } from 'next';
import { GuestWifiPortalPage } from '@/features/marketing/guest-wifi/pages/GuestWifiPortalPage';

export const metadata: Metadata = {
  title: 'Guest Wi-Fi',
  description: 'Sign in to guest Wi-Fi',
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // GuestWifiPortalPage reads the router's redirect params via useSearchParams.
  return (
    <Suspense fallback={<div className="bg-landing-bg min-h-dvh" />}>
      <GuestWifiPortalPage code={code.toUpperCase()} />
    </Suspense>
  );
}
