'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, BellRing, FileSearch, ShieldAlert, SlidersHorizontal, Siren } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

/** Sub-navigation shared by every network-watch admin page. */
export function WatchNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    {
      href: '/admin/network-watch',
      label: t('admin.networkWatch.nav.incidents', 'Down alerts'),
      icon: Siren,
    },
    {
      href: '/admin/network-watch/settings',
      label: t('admin.networkWatch.nav.alertSettings', 'Alert settings'),
      icon: BellRing,
    },
    {
      href: '/admin/network-watch/fraud',
      label: t('admin.networkWatch.nav.fraud', 'Fraud'),
      icon: ShieldAlert,
    },
    {
      href: '/admin/network-watch/fraud/settings',
      label: t('admin.networkWatch.nav.fraudSettings', 'Fraud rules'),
      icon: SlidersHorizontal,
    },
    {
      href: '/admin/network-watch/session-log',
      label: t('admin.networkWatch.nav.sessionLog', 'Connection log'),
      icon: FileSearch,
    },
    {
      href: '/admin/network-watch/usage',
      label: t('admin.networkWatch.nav.usage', 'Live usage'),
      icon: Activity,
    },
  ];
  // Longest matching prefix wins, so /fraud/settings does not also light up /fraud.
  const active = items
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav
      aria-label={t('admin.networkWatch.nav.label', 'Network watch sections')}
      className="border-border/60 bg-card/40 -mx-1 flex gap-1 overflow-x-auto rounded-xl border p-1 backdrop-blur-sm"
    >
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === href ? 'page' : undefined}
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-200 ease-out',
            active === href
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
