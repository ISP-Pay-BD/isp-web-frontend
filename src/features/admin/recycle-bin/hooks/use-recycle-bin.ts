'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { num, str } from '@/lib/api/case';
import { getPagedWithSummary } from '@/features/admin/customer-payments/api/paged';

export interface RecycleBinItem {
  id: string;
  entity: string;
  label: string;
  sourceId: string;
  deletedBy: string;
  deletedAt: string;
  expiresAt: string;
}

export interface RecycleBinParams {
  page: number;
  pageSize: number;
  search?: string;
  entity?: string;
}

const KEY = ['admin', 'recycle-bin'] as const;

/** GET /v1/recycle-bin — tenant bin (paged); tab counts + retention days in `meta.summary`. */
export function useRecycleBin(params: RecycleBinParams) {
  return useQuery({
    queryKey: [...KEY, params],
    queryFn: async ({ signal }) => {
      const res = await getPagedWithSummary<Record<string, unknown>>(
        '/v1/recycle-bin',
        {
          page: params.page,
          per_page: params.pageSize,
          search: params.search || undefined,
          entity: params.entity || undefined,
        },
        signal,
      );
      const summary = res.summary ?? {};
      return {
        items: res.items.map(
          (r): RecycleBinItem => ({
            id: str(r.id),
            entity: str(r.entity ?? r.entity_type),
            label: str(r.entity_label ?? r.label),
            sourceId: str(r.source_id ?? r.entity_id),
            deletedBy: str(r.deleted_by_name),
            deletedAt: str(r.created_at),
            expiresAt: str(r.expires_at),
          }),
        ),
        meta: res.meta,
        counts: (summary.counts && typeof summary.counts === 'object' ? summary.counts : {}) as Record<string, number>,
        retentionDays: num(summary.retention_days, 30),
      };
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * The backend restores / deletes one bin row per call
 * (`POST /v1/recycle-bin/{id}/restore`, `DELETE /v1/recycle-bin/{id}`);
 * a selection is sent as one call per id.
 */
async function eachId(ids: string[], call: (id: string) => Promise<unknown>): Promise<number> {
  const results = await Promise.allSettled(ids.map(call));
  const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (failed) throw failed.reason;
  return results.length;
}

export function useRestoreRecycleBinItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => ({
      restored: await eachId(ids, (id) => http.post(`/v1/recycle-bin/${encodeURIComponent(id)}/restore`)),
    }),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteRecycleBinItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => ({
      deleted: await eachId(ids, (id) => http.delete(`/v1/recycle-bin/${encodeURIComponent(id)}`)),
    }),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

/** DELETE /v1/recycle-bin — one request for the whole tenant bin. */
export function useEmptyRecycleBin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await http.delete<{ deleted?: number }>('/v1/recycle-bin');
      return { deleted: num(res?.deleted, 0) };
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
