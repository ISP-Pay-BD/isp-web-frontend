'use client';

import { useEffect, useState } from 'react';
import { http } from '@/lib/api/client';
import { brandAssets } from '@/config/assets';
import { siteConfig } from '@/config/site';

interface PortalContext {
  slug: string | null;
  name?: string;
  logo_url?: string | null;
}

/**
 * Name and logo of the ISP whose portal this page is (its subdomain or own
 * domain); the platform's own on every other host.
 */
export function usePortalBrand() {
  const [portal, setPortal] = useState<PortalContext | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => http.get<PortalContext>('/v1/public/portal'))
      .then((p) => {
        if (!cancelled && p?.slug) setPortal(p);
      })
      .catch(() => {
        // Platform branding stays.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    isTenant: portal !== null,
    name: portal?.name || siteConfig.name,
    logo: portal?.logo_url || brandAssets.logo,
  };
}
