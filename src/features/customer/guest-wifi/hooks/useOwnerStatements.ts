import { useQuery } from '@tanstack/react-query';
import { http, saveBlob } from '@/lib/api/client';
import { camel, type StatementMonth } from '@/features/admin/guest-reports/types';

const BASE = '/v1/portal/guest-wifi/statements';

export const ownerStatementKeys = {
  months: ['customer', 'guest-wifi', 'statements'] as const,
};

export function useMyStatementMonths() {
  return useQuery({
    queryKey: ownerStatementKeys.months,
    queryFn: async ({ signal }) => camel<StatementMonth[]>(await http.get<unknown>(BASE, undefined, signal)),
  });
}

export function statementPdfUrl(month: string): string {
  return `${BASE}/${encodeURIComponent(month)}/pdf`;
}

/** Saves the signed-in owner's PDF statement for `month` (YYYY-MM). */
export async function downloadMyStatement(month: string) {
  const { blob, filename } = await http.download(statementPdfUrl(month));
  saveBlob(blob, filename ?? `guest-statement-${month}.pdf`);
}
