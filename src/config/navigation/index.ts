/** Portal menus come from the server (`GET /v1/me/access`); only the marketing links live here. */
export type { NavItem } from './types';

export const marketingNavLinks = [
  { label: 'Product', href: '/#product-preview' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Contact', href: '/contact' },
] as const;
