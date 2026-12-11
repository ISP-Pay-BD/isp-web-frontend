/**
 * Is the page served on an ISP's own domain (not under the platform's site)?
 * There the API is reached same-origin (`/api`, proxied by the web server) so the
 * refresh cookie stays first-party, and the host name says nothing about the
 * tenant slug: the backend resolves it from the host.
 *
 * Off unless `NEXT_PUBLIC_TENANT_BASE_DOMAIN` is set.
 */
export function isCustomDomain(
  pageHost: string,
  baseDomain: string | undefined,
  platformUrls: Array<string | undefined>,
): boolean {
  const host = pageHost.toLowerCase();
  const base = baseDomain?.trim().toLowerCase();
  // Dev hosts (localhost, *.localhost, IP) are never custom domains.
  if (!base || !host.includes('.') || host.endsWith('.localhost') || /^[\d.]+$/.test(host)) return false;
  if (host === base || host.endsWith(`.${base}`)) return false;
  return !platformUrls.some((url) => {
    try {
      return new URL(url ?? '').hostname === host;
    } catch {
      return false;
    }
  });
}

export function onCustomDomain(): boolean {
  if (typeof window === 'undefined') return false;
  return isCustomDomain(window.location.hostname, process.env.NEXT_PUBLIC_TENANT_BASE_DOMAIN, [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ]);
}
