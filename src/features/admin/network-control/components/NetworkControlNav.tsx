'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Baby, Cpu, Gauge, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

/** Sub-navigation shared by every network control admin page. */
export function NetworkControlNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    {
      href: '/admin/network-control',
      label: t('admin.networkControl.nav.firmware', 'Firmware'),
      icon: Cpu,
    },
    {
      href: '/admin/network-control/speed',
      label: t('admin.networkControl.nav.speed', 'Guest speed'),
      icon: Gauge,
    },
    {
      href: '/admin/network-control/dns',
      label: t('admin.networkControl.nav.dns', 'DNS filter'),
      icon: ShieldCheck,
    },
    {
      href: '/admin/network-control/parental',
      label: t('admin.networkControl.nav.parental', 'Parental control'),
      icon: Baby,
    },
  ];
  return (
    <nav
      aria-label={t('admin.networkControl.nav.label', 'Network control sections')}
      className="border-border/60 bg-card/40 -mx-1 flex gap-1 overflow-x-auto rounded-xl border p-1 backdrop-blur-sm"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active =
          href === '/admin/network-control' ? pathname === href : pathname.startsWith(href);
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
