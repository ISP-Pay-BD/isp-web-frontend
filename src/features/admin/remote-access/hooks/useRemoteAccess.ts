import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import type { CreatedRemote, RemoteEvent, RemoteSession } from '../types';

const BASE = '/v1/remote/sessions';

export const remoteKeys = {
  all: ['admin', 'remote'] as const,
  list: ['admin', 'remote', 'list'] as const,
  events: (id: number) => ['admin', 'remote', 'events', id] as const,
};

export interface CreateRemoteInput {
  customerId: number | null;
  routerUrl: string;
  note: string;
}

export function createRemoteBody(v: CreateRemoteInput) {
  return {
    customer_id: v.customerId,
    router_url: v.routerUrl.trim() || null,
    note: v.note.trim() || null,
  };
}

export function useRemoteSessions(fast: boolean) {
  return useQuery({
    queryKey: remoteKeys.list,
    queryFn: async ({ signal }) =>
      camelizeKeys<RemoteSession[]>(await http.get<unknown>(BASE, undefined, signal)),
    // Poll quickly while a session waits for the customer or is live.
    refetchInterval: fast ? 3_000 : 30_000,
  });
}

export function useRemoteEvents(id: number | null) {
  return useQuery({
    queryKey: remoteKeys.events(id ?? 0),
    enabled: id != null,
    queryFn: async ({ signal }) =>
      camelizeKeys<RemoteEvent[]>(
        await http.get<unknown>(`${BASE}/${id}/events`, undefined, signal),
      ),
  });
}

export function useCreateRemote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: CreateRemoteInput) =>
      camelizeKeys<CreatedRemote>(await http.post<unknown>(BASE, createRemoteBody(v))),
    onSuccess: () => qc.invalidateQueries({ queryKey: remoteKeys.all }),
    meta: { silent: true },
  });
}

function useSessionAction<T>(action: 'accept' | 'extend' | 'end') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      camelizeKeys<T>(await http.post<unknown>(`${BASE}/${id}/${action}`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: remoteKeys.all }),
  });
}

/** `code` only for a session with `needsCode`. */
export function useOpenRemote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, code }: { id: number; code?: string }) =>
      camelizeKeys<{ proxyUrl: string }>(
        await http.post<unknown>(`${BASE}/${id}/open`, code ? { code } : {}),
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: remoteKeys.all }),
  });
}

export const useAcceptRemote = () => useSessionAction<CreatedRemote>('accept');
export const useExtendRemote = () => useSessionAction<RemoteSession>('extend');
export const useEndRemote = () => useSessionAction<RemoteSession>('end');
