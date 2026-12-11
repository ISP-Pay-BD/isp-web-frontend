'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, http } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import type {
  ActionResult,
  CustomerRemoteSession,
  FixAction,
  FixWifiRun,
} from '@/features/shared/support-assist/types';

const RUNS = '/v1/support-assist/fix-wifi/runs';
/** A diagnosis reads several systems and may ask the AI: allow longer than the default 15 s. */
const RUN_TIMEOUT_MS = 45_000;

export const supportAssistKeys = {
  all: ['customer', 'support-assist'] as const,
  remote: ['customer', 'support-assist', 'remote'] as const,
  runs: ['customer', 'support-assist', 'runs'] as const,
};

export function useMyRemoteSessions() {
  return useQuery({
    queryKey: supportAssistKeys.remote,
    queryFn: async ({ signal }) =>
      camelizeKeys<CustomerRemoteSession[]>(
        await http.get<unknown>('/v1/support-assist/my/remote-sessions', undefined, signal),
      ),
    refetchInterval: 10_000,
  });
}

function useRemoteSessionAction<V>(path: (v: V) => string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => http.post<unknown>(path(v), {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: supportAssistKeys.remote }),
  });
}

/** Puts the customer in the staff queue. */
export const useRequestRemoteHelp = () =>
  useRemoteSessionAction<void>(() => '/v1/support-assist/my/remote-sessions');

export const useEndMyRemoteSession = () =>
  useRemoteSessionAction<number>((id) => `/v1/support-assist/my/remote-sessions/${id}/end`);

/** The ISP app's store link, empty when the platform has not set one. */
export function useAppStoreUrl() {
  return useQuery({
    queryKey: ['public', 'app-store-url'] as const,
    staleTime: 60 * 60 * 1000,
    queryFn: async ({ signal }) =>
      camelizeKeys<{ storeUrl?: string }>(
        await http.get<unknown>('/v1/app/min-version', { platform: 'android' }, signal),
      ).storeUrl ?? '',
  });
}

export function useMyRuns() {
  return useQuery({
    queryKey: supportAssistKeys.runs,
    queryFn: async ({ signal }) =>
      camelizeKeys<FixWifiRun[]>(await http.get<unknown>(RUNS, undefined, signal)),
  });
}

export function startRunBody(locale: string) {
  return { lang: locale === 'en' ? 'en' : 'bn' };
}

export function useStartRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (locale: string) => {
      const res = await apiClient.post<{ data?: unknown }>(RUNS, startRunBody(locale), {
        timeout: RUN_TIMEOUT_MS,
      });
      return camelizeKeys<FixWifiRun>(res.data?.data ?? res.data);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: supportAssistKeys.runs }),
  });
}

export function useRunAction(runId: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action: FixAction) =>
      camelizeKeys<ActionResult>(await http.post<unknown>(`${RUNS}/${runId}/actions`, { action })),
    onSuccess: () => qc.invalidateQueries({ queryKey: supportAssistKeys.runs }),
  });
}

export function useRunFeedback(runId: number | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { helped: boolean; comment?: string }) =>
      camelizeKeys<FixWifiRun>(
        await http.post<unknown>(`${RUNS}/${runId}/feedback`, {
          helped: v.helped,
          comment: v.comment?.trim() || null,
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: supportAssistKeys.runs }),
  });
}
