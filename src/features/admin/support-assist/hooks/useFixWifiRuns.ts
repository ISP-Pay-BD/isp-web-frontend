import { useQuery } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import type { AdminRunPage, FixWifiRun } from '@/features/shared/support-assist/types';

const BASE = '/v1/support-assist/admin/fix-wifi/runs';

export interface RunFilters {
  verdict: string;
  helped: '' | 'yes' | 'no' | 'none';
}

export function runParams(f: RunFilters, page = 1, perPage = 100) {
  const p: Record<string, unknown> = { page, per_page: perPage };
  if (f.verdict) p.verdict = f.verdict;
  if (f.helped) p.helped = f.helped;
  return p;
}

export const fixWifiKeys = {
  all: ['admin', 'fix-wifi-runs'] as const,
  list: (f: RunFilters) => ['admin', 'fix-wifi-runs', 'list', f] as const,
  one: (id: number) => ['admin', 'fix-wifi-runs', 'one', id] as const,
};

export function useFixWifiRuns(f: RunFilters) {
  return useQuery({
    queryKey: fixWifiKeys.list(f),
    queryFn: async ({ signal }) =>
      camelizeKeys<AdminRunPage>(await http.get<unknown>(BASE, runParams(f), signal)),
  });
}

export function useFixWifiRun(id: number | null) {
  return useQuery({
    queryKey: fixWifiKeys.one(id ?? 0),
    enabled: id != null,
    queryFn: async ({ signal }) =>
      camelizeKeys<FixWifiRun>(await http.get<unknown>(`${BASE}/${id}`, undefined, signal)),
  });
}

/** Share of answered runs that helped, as a whole percent (null when nobody answered). */
export function helpedRate(yes: number, no: number): number | null {
  const n = yes + no;
  return n === 0 ? null : Math.round((yes * 100) / n);
}
