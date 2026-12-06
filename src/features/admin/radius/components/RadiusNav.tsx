'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  History,
  KeyRound,
  LayoutDashboard,
  Server,
  Settings2,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

/** Sub-navigation shared by every RADIUS page. */
export function RadiusNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    {
      href: '/admin/radius',
      label: t('admin.radius.nav.overview', 'Overview'),
      icon: LayoutDashboard,
    },
    { href: '/admin/radius/nas', label: t('admin.radius.nav.nas', 'NAS'), icon: Server },
    { href: '/admin/radius/online', label: t('admin.radius.nav.online', 'Online'), icon: Activity },
    {
      href: '/admin/radius/sessions',
      label: t('admin.radius.nav.sessions', 'Sessions'),
      icon: History,
    },
    { href: '/admin/radius/usage', label: t('admin.radius.nav.usage', 'Usage'), icon: BarChart3 },
    {
      href: '/admin/radius/auth-log',
      label: t('admin.radius.nav.authLog', 'Auth log'),
      icon: KeyRound,
    },
    {
      href: '/admin/radius/settings',
      label: t('admin.radius.nav.settings', 'Settings'),
      icon: Settings2,
    },
    {
      href: '/admin/radius/routers',
      label: t('admin.radius.nav.routerTools', 'Router tools'),
      icon: Wrench,
    },
  ];
  return (
    <nav
      aria-label={t('admin.radius.nav.label', 'RADIUS sections')}
      className="border-border/60 bg-card/40 -mx-1 flex gap-1 overflow-x-auto rounded-xl border p-1 backdrop-blur-sm"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === '/admin/radius' ? pathname === href : pathname.startsWith(href);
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
