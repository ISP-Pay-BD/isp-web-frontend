'use client';

import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';

import { replaceQuery } from '@/hooks/use-url-state';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants/status';
import type { CustomerListFilters } from '../types';

export type QuickStatus = 'all' | 'active' | 'online' | 'offline' | 'expired' | 'suspended' | 'due';

export const QUICK_STATUSES: QuickStatus[] = [
  'all',
  'active',
  'online',
  'offline',
  'expired',
  'suspended',
  'due',
];

/** Quick status pill → backend list filter. */
export const QUICK_FILTER: Record<QuickStatus, CustomerListFilters> = {
  all: {},
  active: { status: 'active' },
  online: { connection: 'online' },
  offline: { connection: 'offline' },
  expired: { status: 'expired' },
  suspended: { connStatus: 'disconn' },
  due: { status: 'due' },
};

/**
 * Every filter, the search text, the page and the page size live in the URL (`?status=expired&area=3&page=2`), so
 * Back, refresh and shared links keep the same view and the dashboard can link straight into a filtered list.
 */
export function useCustomerListUrl() {
  const params = useSearchParams();
  const read = (key: string, fallback = 'all') => params.get(key) || fallback;
  const status = read('status');
  const state = {
    status: (QUICK_STATUSES as string[]).includes(status)
      ? (status as QuickStatus)
      : ('all' as QuickStatus),
    area: read('area'),
    subArea: read('subArea'),
    pkg: read('package'),
    router: read('router'),
    conn: read('conn'),
    expiry: read('expiry'),
    reseller: read('resellerId', ''),
    search: read('q', ''),
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize: Number(params.get('size')) || DEFAULT_PAGE_SIZE,
  };
  const update = useCallback((patch: Record<string, string | number | null>) => {
    replaceQuery((p) => {
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === '' || value === 'all') p.delete(key);
        else p.set(key, String(value));
      }
      // a changed filter, search or page size starts again from page 1
      if (!('page' in patch)) p.delete('page');
    });
  }, []);
  return { state, update };
}

export type CustomerListUrlState = ReturnType<typeof useCustomerListUrl>['state'];
export type CustomerListUrlUpdate = ReturnType<typeof useCustomerListUrl>['update'];
