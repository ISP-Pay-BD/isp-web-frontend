'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  Clock3,
  HandCoins,
  LayoutDashboard,
  ReceiptText,
  Router,
  Send,
  Store,
  Tags,
  Ticket,
  BadgeCheck,
  MessageSquareText,
  Palette,
  PlayCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

/** Sub-navigation shared by every guest Wi-Fi admin page. */
export function GuestNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    {
      href: '/admin/guest-wifi',
      label: t('admin.guestWifi.nav.overview', 'Overview'),
      icon: LayoutDashboard,
    },
    {
      href: '/admin/guest-wifi/spots',
      label: t('admin.guestWifi.nav.spots', 'Spots'),
      icon: Router,
    },
    { href: '/admin/guest-wifi/plans', label: t('admin.guestWifi.nav.plans', 'Plans'), icon: Tags },
    {
      href: '/admin/guest-wifi/pricing',
      label: t('admin.guestWifi.nav.pricing', 'Pricing'),
      icon: Clock3,
    },
    {
      href: '/admin/guest-wifi/subscriptions',
      label: t('admin.guestWifi.nav.subscriptions', 'Subscriptions'),
      icon: CalendarDays,
    },
    {
      href: '/admin/guest-wifi/vouchers',
      label: t('admin.guestWifi.nav.vouchers', 'Vouchers'),
      icon: Ticket,
    },
    {
      href: '/admin/guest-wifi/sales',
      label: t('admin.guestWifi.nav.sales', 'Sales'),
      icon: ReceiptText,
    },
    {
      href: '/admin/guest-wifi/resellers',
      label: t('admin.guestWifi.nav.resellers', 'Resellers'),
      icon: Store,
    },
    {
      href: '/admin/guest-wifi/payouts',
      label: t('admin.guestWifi.nav.payouts', 'Owner payouts'),
      icon: HandCoins,
    },
    {
      href: '/admin/guest-wifi/auto-payout',
      label: t('admin.guestWifi.nav.autoPayout', 'Auto payout'),
      icon: Send,
    },
    {
      href: '/admin/guest-wifi/reports',
      label: t('admin.guestWifi.nav.reports', 'Reports'),
      icon: BarChart3,
    },
    {
      href: '/admin/guest-wifi/branding',
      label: t('admin.guestWifi.nav.branding', 'Captive page'),
      icon: Palette,
    },
    {
      href: '/admin/guest-wifi/ads',
      label: t('admin.guestWifi.nav.ads', 'Ads'),
      icon: PlayCircle,
    },
    {
      href: '/admin/guest-wifi/reviews',
      label: t('admin.guestWifi.nav.reviews', 'Reviews'),
      icon: MessageSquareText,
    },
    {
      href: '/admin/guest-wifi/identity',
      label: t('admin.guestWifi.nav.identity', 'Identity'),
      icon: BadgeCheck,
    },
  ];
  return (
    <nav
      aria-label={t('admin.guestWifi.nav.label', 'Guest Wi-Fi sections')}
      className="border-border/60 bg-card/40 -mx-1 flex gap-1 overflow-x-auto rounded-xl border p-1 backdrop-blur-sm"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === '/admin/guest-wifi' ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-200 ease-out',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
