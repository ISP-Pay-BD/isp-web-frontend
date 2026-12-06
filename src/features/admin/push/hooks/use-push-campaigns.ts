'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  pushService,
  type CreateCampaignPayload,
  type TestPushPayload,
} from '@/lib/api/services/push.service';

export const pushKeys = {
  status: ['admin', 'push', 'status'] as const,
  campaigns: ['admin', 'push', 'campaigns'] as const,
};

/** GET /v1/push/status — device/tenant counts. */
export function usePushStatus() {
  return useQuery({
    queryKey: pushKeys.status,
    queryFn: ({ signal }) => pushService.getStatus(signal),
  });
}

/** GET /v1/push/campaigns?page=1&limit=20 */
export function usePushCampaigns() {
  return useQuery({
    queryKey: pushKeys.campaigns,
    queryFn: ({ signal }) => pushService.getCampaigns(1, 20, signal),
  });
}

/** POST /v1/push/campaigns — refreshes the history on success. Toasts are the caller's. */
export function useSendPushCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCampaignPayload) => pushService.sendCampaign(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pushKeys.campaigns });
    },
    meta: { silent: true },
  });
}

/** POST /v1/push/test */
export function useSendTestPush() {
  return useMutation({
    mutationFn: (payload: TestPushPayload) => pushService.sendTestPush(payload),
    meta: { silent: true },
  });
}
