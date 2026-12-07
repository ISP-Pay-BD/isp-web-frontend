import type { MetadataRoute } from 'next';
import { fetchBlogSeoList } from '@/features/marketing/blog/lib/blog-seo';

const PUBLIC_ROUTES = [
  '/',
  '/pricing',
  '/blog',
  '/templates',
  '/contact',
  '/help',
  '/status',
  '/privacy',
  '/terms',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://isppaybd.com').replace(/\/$/, '');
  const lastModified = new Date();
  const fixed: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === '/' || route === '/blog' ? 'daily' : 'weekly',
    priority: route === '/' ? 1 : route === '/pricing' ? 0.9 : 0.7,
  }));
  const posts: MetadataRoute.Sitemap = (await fetchBlogSeoList()).map((post) => {
    const stamp = Date.parse((post.updated_at || post.published_at || '').replace(' ', 'T'));
    return {
      url: `${baseUrl}/blog/${encodeURIComponent(post.slug)}`,
      lastModified: Number.isNaN(stamp) ? lastModified : new Date(stamp),
      changeFrequency: 'monthly',
      priority: 0.6,
    };
  });
  return [...fixed, ...posts];
}
