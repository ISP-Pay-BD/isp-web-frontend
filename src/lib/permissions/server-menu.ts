import type { NavItem } from '@/config/navigation';
import type { AccessMenuGroup, AccessMenuItem } from '@/lib/api/services/access.service';

/**
 * Server menu → sidebar tree. Each group is a section; entries with neither page nor children are dropped.
 * `opensWhenExpired` is passed only for an expired subscription: then an entry needs the server's
 * `expired_only` / `keep_when_expired` flag or a page that still opens. Otherwise `expired_only` entries are hidden.
 */
export function toNavItems(
  menu: AccessMenuGroup[],
  locale: string,
  opensWhenExpired?: (href: string) => boolean,
): NavItem[] {
  const bn = locale === 'bn';
  const convert = (items: AccessMenuItem[], section: string): NavItem[] =>
    items.flatMap((item) => {
      if (!opensWhenExpired && item.expired_only) return [];
      const children = item.children?.length ? convert(item.children, section) : undefined;
      if (!item.href && !children?.length) return [];
      const kept = !opensWhenExpired || item.expired_only || item.keep_when_expired;
      if (!kept && !children?.length && !opensWhenExpired(item.href as string)) return [];
      return [
        {
          id: item.id,
          label: (bn && item.name_bn) || item.name,
          href: item.href || undefined,
          icon: item.icon || undefined,
          badge: item.count ?? undefined,
          section,
          children: children?.length ? children : undefined,
        },
      ];
    });
  return menu.flatMap((group) => convert(group.items, (bn && group.label_bn) || group.label));
}
