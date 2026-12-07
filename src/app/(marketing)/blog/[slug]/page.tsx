import type { Metadata } from 'next';
import { BlogDetailPage } from '@/features/marketing/blog';
import { fetchBlogSeoPost } from '@/features/marketing/blog/lib/blog-seo';

const FALLBACK: Metadata = { title: 'Blog — ISP Pay BD', description: 'An article from the ISP Pay BD blog.' };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchBlogSeoPost(slug);
  if (!post) return FALLBACK;
  const title = `${post.title} — ISP Pay BD`;
  const description = post.excerpt || FALLBACK.description || undefined;
  const images = post.thumbnail ? [{ url: post.thumbnail }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', title, description, images, publishedTime: post.published_at ?? undefined },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description },
  };
}

export default function BlogPostRoute() {
  return <BlogDetailPage />;
}
