'use client';

import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/i18n/locale-context';
import { useAdminPackageOptions } from '../hooks/use-admin-management';

export const EMPTY_ADMIN_FILTERS = {
  role: '',
  package_id: '',
  payment_status: '',
  conn_status: '',
  status: '',
  customer_range: '',
  sort: '',
};

export type AdminFilters = typeof EMPTY_ADMIN_FILTERS;

const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-xs';

/** PHP Second Admins filter bar, plus the role filter. */
export function AdminListFilters({ value, onChange }: { value: AdminFilters; onChange: (next: AdminFilters) => void }) {
  const t = useTranslations();
  const packages = useAdminPackageOptions();

  const selects: { key: keyof AdminFilters; label: string; options: [string, string][] }[] = [
    {
      key: 'package_id',
      label: t('platform.admins.filters.allPackages', 'All packages'),
      options: (packages.data?.items ?? []).map((p) => [String(p.id), p.name]),
    },
    {
      key: 'payment_status',
      label: t('platform.admins.filters.allPayment', 'All payment'),
      options: [
        ['active', t('platform.admins.filters.paid', 'Paid')],
        ['trial', t('platform.admins.filters.trial', 'Trial')],
        ['inactive', t('platform.admins.filters.expired', 'Expired / inactive')],
      ],
    },
    {
      key: 'conn_status',
      label: t('platform.admins.filters.allConn', 'All connection status'),
      options: [
        ['conn', t('platform.admins.filters.connected', 'Connected')],
        ['disconn', t('platform.admins.filters.disconnected', 'Disconnected')],
      ],
    },
    {
      key: 'status',
      label: t('platform.admins.list.allAccounts', 'All accounts'),
      options: [
        ['active', t('status.active', 'Active')],
        ['inactive', t('status.inactive', 'Inactive')],
      ],
    },
    {
      key: 'customer_range',
      label: t('platform.admins.filters.allCounts', 'All customer counts'),
      options: [
        ['zero', t('platform.admins.filters.rangeZero', '0 customers')],
        ['1-50', t('platform.admins.filters.range50', '1 - 50 customers')],
        ['51-200', t('platform.admins.filters.range200', '51 - 200 customers')],
        ['201-500', t('platform.admins.filters.range500', '201 - 500 customers')],
        ['500+', t('platform.admins.filters.rangeMore', '500+ customers')],
      ],
    },
    {
      key: 'sort',
      label: t('platform.admins.filters.sortNewest', 'Sort: newest'),
      options: [
        ['customers_desc', t('platform.admins.filters.mostCustomers', 'Sort: most customers')],
        ['customers_asc', t('platform.admins.filters.fewestCustomers', 'Sort: fewest customers')],
        ['routers_desc', t('platform.admins.filters.mostRouters', 'Sort: most routers')],
        ['oldest', t('platform.admins.filters.oldest', 'Sort: oldest first')],
      ],
    },
    {
      key: 'role',
      label: t('platform.admins.list.allRoles', 'All roles'),
      options: [
        ['admin', t('platform.admins.list.tenantAdmins', 'Tenant admins')],
        ['super_admin', t('platform.admins.list.superAdmins', 'Super admins')],
      ],
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selects.map((s) => (
        <select
          key={s.key}
          aria-label={s.label}
          className={selectClass}
          value={value[s.key]}
          onChange={(e) => onChange({ ...value, [s.key]: e.target.value })}
        >
          <option value="">{s.label}</option>
          {s.options.map(([option, text]) => (
            <option key={option} value={option}>
              {text}
            </option>
          ))}
        </select>
      ))}
      <Button type="button" variant="ghost" size="sm" className="h-9 text-xs" onClick={() => onChange(EMPTY_ADMIN_FILTERS)}>
        <RotateCcw className="mr-1 h-3.5 w-3.5" /> {t('platform.admins.filters.reset', 'Reset')}
      </Button>
    </div>
  );
}
