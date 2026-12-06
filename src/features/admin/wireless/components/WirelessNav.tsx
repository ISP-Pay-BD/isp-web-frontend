'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BellRing,
  LayoutDashboard,
  Map as MapIcon,
  RadioTower,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

/** Sub-navigation shared by every wireless page. */
export function WirelessNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    {
      href: '/admin/wireless',
      label: t('admin.wireless.nav.overview', 'Sites'),
      icon: LayoutDashboard,
    },
    {
      href: '/admin/wireless/aps',
      label: t('admin.wireless.nav.aps', 'Access points'),
      icon: RadioTower,
    },
    { href: '/admin/wireless/ssids', label: t('admin.wireless.nav.ssids', 'SSIDs'), icon: Wifi },
    {
      href: '/admin/wireless/clients',
      label: t('admin.wireless.nav.clients', 'Clients'),
      icon: Smartphone,
    },
    {
      href: '/admin/wireless/reports',
      label: t('admin.wireless.nav.reports', 'Reports'),
      icon: BarChart3,
    },
    {
      href: '/admin/wireless/map',
      label: t('admin.wireless.nav.map', 'Coverage map'),
      icon: MapIcon,
    },
    {
      href: '/admin/wireless/alerts',
      label: t('admin.wireless.nav.alerts', 'Alerts'),
      icon: BellRing,
    },
  ];
  return (
    <nav
      aria-label={t('admin.wireless.nav.label', 'Wireless sections')}
      className="border-border/60 bg-card/40 -mx-1 flex gap-1 overflow-x-auto rounded-xl border p-1 backdrop-blur-sm"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === '/admin/wireless' ? pathname === href : pathname.startsWith(href);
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
