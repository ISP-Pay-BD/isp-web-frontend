'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accessApi } from '../api';
import type { UserAccessInput } from '../types';

const KEY = ['access'] as const;

export const useAccessCatalog = () =>
  useQuery({ queryKey: [...KEY, 'catalog'], queryFn: ({ signal }) => accessApi.catalog(signal) });

export const useTemplates = () =>
  useQuery({ queryKey: [...KEY, 'roles'], queryFn: ({ signal }) => accessApi.roles(signal) });

export const useAccessUsers = (params: { search?: string; role_id?: number; page: number }) =>
  useQuery({
    queryKey: [...KEY, 'users', params],
    queryFn: ({ signal }) => accessApi.users(params, signal),
    placeholderData: keepPreviousData,
  });

export const useAccessUser = (id: number) =>
  useQuery({ queryKey: [...KEY, 'user', id], queryFn: ({ signal }) => accessApi.user(id, signal) });

export const useAccessAudit = (params: { user_id?: number; page: number }, enabled = true) =>
  useQuery({
    queryKey: [...KEY, 'audit', params],
    queryFn: ({ signal }) => accessApi.audit(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });

export const usePopOptions = (enabled: boolean) =>
  useQuery({ queryKey: [...KEY, 'pops'], queryFn: ({ signal }) => accessApi.pops(signal), enabled });

/** Every write can change counts, effective lists and the audit log: refetch all of it. */
function useAccessMutation<V, R>(mutationFn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) });
}

export const useCreateTemplate = () => useAccessMutation(accessApi.createRole);

export const useSaveTemplate = () =>
  useAccessMutation(
    async (v: { id: number; details?: { name: string; description: string }; permissions?: string[] }) => {
      if (v.details) await accessApi.updateRole(v.id, v.details);
      if (v.permissions) await accessApi.setRolePermissions(v.id, v.permissions);
    },
  );

export const useDeleteTemplate = () => useAccessMutation(accessApi.deleteRole);

export const useSaveUserAccess = (id: number) =>
  useAccessMutation((input: UserAccessInput) => accessApi.saveUser(id, input));
