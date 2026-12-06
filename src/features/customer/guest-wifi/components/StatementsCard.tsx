'use client';

import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { monthLabel, signedTaka, taka } from '@/features/admin/guest-reports/types';
import { downloadMyStatement, useMyStatementMonths } from '../hooks/useOwnerStatements';

/** Monthly statements the spot owner can download as PDF. */
export function StatementsCard() {
  const { t, locale } = useLocale();
  const months = useMyStatementMonths();
  const [busy, setBusy] = useState('');

  const download = async (month: string) => {
    setBusy(month);
    try {
      await downloadMyStatement(month);
    } catch (e) {
      handleApiError(e);
    } finally {
      setBusy('');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('customer.guestReports.statements', 'Statements')}</CardTitle>
      </CardHeader>
      <CardContent>
        {months.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : months.isError ? (
          <p className="text-destructive text-sm">
            {t('customer.guestReports.loadFailed', 'Could not load your statements.')}
          </p>
        ) : (months.data ?? []).length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t('customer.guestReports.none', 'Your first monthly statement appears after your first earning.')}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {(months.data ?? []).map((m) => (
              <li key={m.month} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{monthLabel(m.month, locale === 'bn' ? 'bn-BD' : 'en-US')}</p>
                  <p className="text-muted-foreground text-xs">
                    {t('customer.guestReports.line', 'Earned {earned} · payouts {payouts}', {
                      earned: taka(m.earningsCents),
                      payouts: signedTaka(m.payoutsCents, taka),
                    })}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === m.month}
                  onClick={() => download(m.month)}
                  aria-label={t('customer.guestReports.downloadFor', 'Download PDF for {month}', { month: m.month })}
                >
                  <FileDown className="mr-1.5 h-4 w-4" />
                  {t('customer.guestReports.pdf', 'PDF')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
