/**
 * Server-side blog reads for SEO (L8-36): per-post metadata and sitemap entries.
 * Cached for an hour so crawlers and share-card bots do not hit the API on every request.
 */
// Same base as `@/lib/api/client`, without pulling the browser axios client into server code.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL
  ? `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}/api`
  : 'http://localhost:8080/api';

export type BlogSeoPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  thumbnail: string | null;
  updated_at: string | null;
  published_at: string | null;
};

async function getData(path: string): Promise<unknown> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: unknown };
    return body?.data ?? null;
  } catch {
    return null;
  }
}

/** GET /v1/public/blogs/{slug} → `{ post }`; null when missing or the API is down. */
export async function fetchBlogSeoPost(slug: string): Promise<BlogSeoPost | null> {
  const data = (await getData(`/v1/public/blogs/${encodeURIComponent(slug)}`)) as {
    post?: BlogSeoPost;
  } | null;
  return data?.post ?? null;
}

/** GET /v1/public/blogs (no page = every published post) → `{ items }`. */
export async function fetchBlogSeoList(): Promise<BlogSeoPost[]> {
  const data = (await getData('/v1/public/blogs')) as { items?: BlogSeoPost[] } | null;
  return Array.isArray(data?.items) ? data.items : [];
}
