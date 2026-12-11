/** A sidebar / palette entry, built from the server menu (see `lib/permissions/server-menu.ts`). */
export interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon?: string;
  section?: string;
  children?: NavItem[];
  badge?: number;
}
