'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';

/**
 * L7-8: the platform owner has no tenant, so the tenant WhatsApp API
 * (`/v1/reseller/whatsapp/*`) answers 403 for super_admin. The platform pages
 * use the super_admin-only endpoints instead.
 */
export interface GlobalWahaDefaults {
  waha_base_url: string;
  has_api_key: boolean;
  api_key_masked: string;
}

const KEY = ['platform', 'whatsapp', 'global-waha'] as const;

export function useGlobalWaha() {
  return useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => http.get<GlobalWahaDefaults>('/v1/whatsapp/global-waha', undefined, signal),
  });
}

export function useSaveGlobalWaha() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { waha_base_url: string; waha_api_key?: string }) =>
      http.put<GlobalWahaDefaults>('/v1/whatsapp/global-waha', body),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}
