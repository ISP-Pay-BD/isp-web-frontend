export interface CustomerMovieServer {
  id: string;
  name: string;
  url: string;
  details: string;
  rating: number | null;
  imageUrl: string | null;
}

/** One row of GET /common/movieservers (PHP `MovieServersController::index`, the customer "Live TV & Movies" list). */
export function mapMovieServer(raw: unknown): CustomerMovieServer {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rating = r.rating === undefined || r.rating === null || r.rating === '' ? null : Number(r.rating);
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? ''),
    url: String(r.url ?? ''),
    details: r.details ? String(r.details) : '',
    rating: rating !== null && Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : null,
    imageUrl: r.image_url ? String(r.image_url) : null,
  };
}

/** Only http(s) links are opened — a stored `javascript:` URL must never become a clickable link. */
export function safeExternalUrl(url: string): string | null {
  const v = url.trim();
  if (!v) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `http://${v}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
