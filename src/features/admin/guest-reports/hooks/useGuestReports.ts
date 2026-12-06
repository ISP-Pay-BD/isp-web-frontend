import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, saveBlob } from '@/lib/api/client';
import {
  camel,
  feesBody,
  type GatewayFee,
  type Heatmap,
  type MapSpot,
  type OwnerOption,
  type OwnerStatement,
  type PnlReport,
  type PnlSort,
  type SortDir,
  type StatementMonth,
} from '../types';

const BASE = '/v1/guest-reports';

export interface HeatmapParams {
  from: string;
  to: string;
  spotId?: number;
}

export interface PnlParams {
  from: string;
  to: string;
  sort: PnlSort;
  dir: SortDir;
}

export const guestReportKeys = {
  all: ['admin', 'guest-reports'] as const,
  map: (status: string) => ['admin', 'guest-reports', 'map', status] as const,
  heatmap: (p: HeatmapParams) => ['admin', 'guest-reports', 'heatmap', p] as const,
  pnl: (p: PnlParams) => ['admin', 'guest-reports', 'pnl', p] as const,
  fees: ['admin', 'guest-reports', 'fees'] as const,
  owners: ['admin', 'guest-reports', 'owners'] as const,
  months: (owner: number) => ['admin', 'guest-reports', 'months', owner] as const,
  statement: (owner: number, month: string) =>
    ['admin', 'guest-reports', 'statement', owner, month] as const,
};

/** Query params without empty values, snake_cased for the API. */
export function heatmapQuery(p: HeatmapParams): Record<string, string | number> {
  const q: Record<string, string | number> = {};
  if (p.from) q.from = p.from;
  if (p.to) q.to = p.to;
  if (p.spotId) q.spot_id = p.spotId;
  return q;
}

export function pnlQuery(p: PnlParams, format?: 'csv' | 'xlsx'): Record<string, string> {
  const q: Record<string, string> = { sort: p.sort, dir: p.dir };
  if (p.from) q.from = p.from;
  if (p.to) q.to = p.to;
  if (format) q.format = format;
  return q;
}

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

export function useSpotMap(status: string) {
  return useQuery({
    queryKey: guestReportKeys.map(status),
    queryFn: ({ signal }) => get<MapSpot[]>('/spot-map', status ? { status } : undefined, signal),
    refetchInterval: 60_000,
  });
}

export function useHeatmap(p: HeatmapParams) {
  return useQuery({
    queryKey: guestReportKeys.heatmap(p),
    queryFn: ({ signal }) => get<Heatmap>('/heatmap', heatmapQuery(p), signal),
  });
}

export function usePnl(p: PnlParams) {
  return useQuery({
    queryKey: guestReportKeys.pnl(p),
    queryFn: ({ signal }) => get<PnlReport>('/pnl', pnlQuery(p), signal),
  });
}

export function useGatewayFees() {
  return useQuery({
    queryKey: guestReportKeys.fees,
    queryFn: ({ signal }) => get<GatewayFee[]>('/gateway-fees', undefined, signal),
  });
}

export function useSaveGatewayFees() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fees: { method: string; feePercent: string | number }[]) =>
      camel<GatewayFee[]>(await http.put<unknown>(`${BASE}/gateway-fees`, feesBody(fees))),
    onSuccess: () => qc.invalidateQueries({ queryKey: guestReportKeys.all }),
  });
}

export function useOwners() {
  return useQuery({
    queryKey: guestReportKeys.owners,
    queryFn: ({ signal }) => get<OwnerOption[]>('/owners', undefined, signal),
  });
}

export function useOwnerMonths(owner: number | null) {
  return useQuery({
    queryKey: guestReportKeys.months(owner ?? 0),
    queryFn: ({ signal }) =>
      get<StatementMonth[]>(`/owners/${owner}/statements`, undefined, signal),
    enabled: !!owner,
  });
}

export function useOwnerStatement(owner: number | null, month: string) {
  return useQuery({
    queryKey: guestReportKeys.statement(owner ?? 0, month),
    queryFn: ({ signal }) =>
      get<OwnerStatement>(
        `/owners/${owner}/statements/${encodeURIComponent(month)}`,
        undefined,
        signal,
      ),
    enabled: !!owner && /^\d{4}-\d{2}$/.test(month),
  });
}

/** Downloads a file endpoint and saves it under the server's name (or `fallback`). */
export async function downloadFile(
  url: string,
  fallback: string,
  params?: Record<string, unknown>,
) {
  const { blob, filename } = await http.download(url, params);
  saveBlob(blob, filename ?? fallback);
}

export function downloadPnl(p: PnlParams, format: 'csv' | 'xlsx') {
  return downloadFile(`${BASE}/pnl/export`, `guest-spot-pnl.${format}`, pnlQuery(p, format));
}

export function downloadOwnerStatement(owner: number, month: string) {
  return downloadFile(
    `${BASE}/owners/${owner}/statements/${encodeURIComponent(month)}/pdf`,
    `guest-statement-${owner}-${month}.pdf`,
  );
}
