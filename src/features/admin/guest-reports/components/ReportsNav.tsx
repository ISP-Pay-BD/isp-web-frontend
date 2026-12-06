'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarClock, FileText, MapPinned, Scale } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';

export const REPORTS_BASE = '/admin/guest-wifi/reports';

/** Tabs shared by the guest Wi-Fi report pages. */
export function ReportsNav() {
  const t = useTranslations();
  const pathname = usePathname();
  const items = [
    { href: REPORTS_BASE, label: t('admin.guestReports.nav.map', 'Spot map'), icon: MapPinned },
    {
      href: `${REPORTS_BASE}/heatmap`,
      label: t('admin.guestReports.nav.heatmap', 'Busy hours'),
      icon: CalendarClock,
    },
    { href: `${REPORTS_BASE}/pnl`, label: t('admin.guestReports.nav.pnl', 'Profit and loss'), icon: Scale },
    {
      href: `${REPORTS_BASE}/statements`,
      label: t('admin.guestReports.nav.statements', 'Owner statements'),
      icon: FileText,
    },
  ];
  return (
    <nav
      aria-label={t('admin.guestReports.nav.label', 'Guest Wi-Fi reports')}
      className="flex gap-1 overflow-x-auto"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === REPORTS_BASE ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-1.5 text-xs font-medium transition-colors duration-200',
              active
                ? 'border-primary text-foreground'
                : 'text-muted-foreground hover:text-foreground border-transparent',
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
