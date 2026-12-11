'use client';

import { useMemo } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useAccessStore } from '@/stores/access-store';
import { useLocale } from '@/i18n/locale-context';
import { isExpiredPathAllowed } from '@/lib/auth/route-access';
import { toNavItems } from '@/lib/permissions/server-menu';
import type { NavItem } from '@/config/navigation';
import { useEngineCatalog } from '@/features/admin/engines/hooks/use-engines';

/** Pages whose menu group also lists the live engine catalog. */
const ENGINE_PAGES = ['/admin/engines', '/platform/engines'];

/** The menu of the signed-in user, as the server built it (`GET /v1/me/access`). */
export function useFilteredNav(): NavItem[] {
  const user = useAuthStore((s) => s.user);
  const menu = useAccessStore((s) => s.menu);
  const { locale } = useLocale();

  const base = useMemo(
    () =>
      toNavItems(
        menu,
        locale,
        user?.status === 'inactive' ? (href) => isExpiredPathAllowed(user.role, href) : undefined,
      ),
    [menu, locale, user],
  );

  const enginePage = useMemo(
    () =>
      ENGINE_PAGES.find((page) => base.some((i) => i.href === page || i.children?.some((c) => c.href === page))),
    [base],
  );
  const engines = useEngineCatalog({ perPage: 50 }, { enabled: !!enginePage });
  const engineItems = engines.data?.items;

  return useMemo(() => {
    if (!enginePage || !engineItems) return base;
    return base.map((item) =>
      item.children?.some((c) => c.href === enginePage)
        ? {
            ...item,
            children: [
              ...item.children,
              ...engineItems.map((e) => ({ id: `engine-${e.slug}`, label: e.name, section: item.section, href: `${enginePage}/${encodeURIComponent(e.slug)}` })),
            ],
          }
        : item,
    );
  }, [base, enginePage, engineItems]);
}
