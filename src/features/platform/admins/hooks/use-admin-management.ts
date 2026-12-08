'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { platformService } from '@/lib/api/services/platform.service';
import { adminsApi } from '../api/admins.api';
import type { AdminCreateValues, AdminEditValues } from '../schemas/admin.schema';

export const adminKeys = {
  all: ['platform', 'admins'] as const,
  details: (id: string) => ['platform', 'admins', 'details', id] as const,
  tenantOptions: (search: string) => ['platform', 'admins', 'tenant-options', search] as const,
  packages: ['platform', 'admins', 'packages'] as const,
};

export function useAdminDetails(id: string) {
  return useQuery({
    queryKey: adminKeys.details(id),
    queryFn: ({ signal }) => adminsApi.details(id, signal),
    enabled: Boolean(id),
    retry: false,
  });
}

/** Portal picker for "Add admin" — the platform tenants list. */
export function useTenantOptions(search: string) {
  return useQuery({
    queryKey: adminKeys.tenantOptions(search),
    queryFn: ({ signal }) => platformService.getTenants({ page: 1, perPage: 50, search }, signal),
    staleTime: 30_000,
  });
}

export function useAdminPackageOptions() {
  return useQuery({
    queryKey: adminKeys.packages,
    queryFn: ({ signal }) => platformService.getAdminPackages(signal),
    staleTime: 5 * 60_000,
  });
}

function useInvalidateAdmins() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: adminKeys.all });
}

export function useCreateAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    meta: { silent: true },
    mutationFn: (v: AdminCreateValues) => adminsApi.create(v),
    onSuccess: invalidate,
  });
}

export function useUpdateAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, values }: { id: string; values: AdminEditValues }) => adminsApi.update(id, values),
    onSuccess: invalidate,
  });
}

export function useSetAdminStatus() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'inactive' }) => adminsApi.setStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useDeleteAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    mutationFn: (id: string) => adminsApi.remove(id),
    onSuccess: invalidate,
  });
}

export function useUpdateAdminSubscription() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, body }: { id: string; body: Record<string, string> }) => adminsApi.updateSubscription(id, body),
    onSuccess: invalidate,
  });
}

export function useAdjustAdminWallet(id: string) {
  const qc = useQueryClient();
  return useMutation({
    meta: { silent: true },
    mutationFn: (body: { amount: string; description: string }) => adminsApi.adjustWallet(id, body),
    // The balance also shows on the billing page, whose query sits outside adminKeys.
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform'] }),
  });
}

export function useExportActiveCustomers() {
  return useMutation({
    mutationFn: ({ adminId, format }: { adminId?: string; format: 'csv' | 'xlsx' }) =>
      adminsApi.exportActiveCustomers(adminId, format),
  });
}
