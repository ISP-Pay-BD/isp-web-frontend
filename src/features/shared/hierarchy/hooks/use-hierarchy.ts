'use client';

import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/lib/api/services/admin.service';
import type { HierarchyScope } from '../types';

export function useHierarchyTree(scope: HierarchyScope, resellerId?: string) {
  return useQuery({
    queryKey: ['hierarchy', scope, resellerId ?? 'default'],
    queryFn: ({ signal }) => adminService.getHierarchyTree(scope, resellerId, signal),
  });
}

export function useResellerSubscribers(
  resellerId: string | null | undefined,
  params?: { page?: number; limit?: number; search?: string; status?: string },
) {
  return useQuery({
    queryKey: ['hierarchy', 'reseller-subscribers', resellerId, params],
    queryFn: ({ signal }) => adminService.getResellerSubscribers(resellerId!, params, signal),
    enabled: Boolean(resellerId),
  });
}
