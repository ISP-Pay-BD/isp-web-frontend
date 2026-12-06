'use client';

import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { signedTaka, taka, type OwnerStatement, type StatementEntry } from '../types';

/** On-screen version of the owner's monthly statement (the PDF has the same figures). */
export function StatementView({ statement: s }: { statement: OwnerStatement }) {
  const { t } = useLocale();
  const entryLabel = (e: StatementEntry) =>
    e.kind === 'payout'
      ? t('admin.guestReports.statement.payout', 'Payout #{id}', { id: e.payoutId ?? '' })
      : e.kind === 'payout_back'
        ? t('admin.guestReports.statement.payoutBack', 'Payout #{id} returned', {
            id: e.payoutId ?? '',
          })
        : t('admin.guestReports.statement.adjustment', 'Adjustment');

  const summary: [string, string, boolean?][] = [
    [t('admin.guestReports.statement.opening', 'Opening balance'), taka(s.openingCents)],
    [t('admin.guestReports.statement.earnings', 'Earnings'), signedTaka(s.earningsCents, taka)],
    [t('admin.guestReports.statement.payouts', 'Payouts'), signedTaka(s.payoutsCents, taka)],
    [
      t('admin.guestReports.statement.adjustments', 'Adjustments'),
      signedTaka(s.adjustmentsCents, taka),
    ],
    [t('admin.guestReports.statement.closing', 'Closing balance'), taka(s.closingCents), true],
  ];

  return (
    <div className="space-y-5 text-sm">
      <p className="text-muted-foreground">
        {t('admin.guestReports.statement.period', '{owner} · {from} to {to}', {
          owner: s.ownerName,
          from: s.periodFrom,
          to: s.periodTo,
        })}
      </p>
      <dl className="grid gap-3 sm:grid-cols-5">
        {summary.map(([k, v, strong]) => (
          <div key={k} className="rounded-lg border p-3">
            <dt className="text-muted-foreground text-xs">{k}</dt>
            <dd className={`font-mono tabular-nums ${strong ? 'text-base font-semibold' : ''}`}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <section>
        <h3 className="mb-2 font-medium">
          {t('admin.guestReports.statement.bySpot', 'Earnings by spot')}
        </h3>
        {s.spots.length === 0 ? (
          <p className="text-muted-foreground">
            {t('admin.guestReports.statement.noEarnings', 'No earnings this month.')}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {s.spots.map((sp) => (
              <li
                key={`${sp.spotId ?? 'x'}-${sp.spotName}`}
                className="flex justify-between gap-3 py-1.5"
              >
                <span>
                  {sp.spotName}{' '}
                  <span className="text-muted-foreground text-xs">
                    {t('admin.guestReports.statement.passes', '{count} passes', {
                      count: sp.passes,
                    })}
                  </span>
                </span>
                <span className="font-mono tabular-nums">{taka(sp.earnedCents)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h3 className="mb-2 font-medium">
          {t('admin.guestReports.statement.movements', 'Payouts and adjustments')}
        </h3>
        {s.entries.length === 0 ? (
          <p className="text-muted-foreground">
            {t('admin.guestReports.statement.noEntries', 'None this month.')}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {s.entries.map((e, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5">
                <span>
                  {entryLabel(e)}{' '}
                  <span className="text-muted-foreground text-xs">{when(e.createdAt)}</span>
                </span>
                <span
                  className={`font-mono tabular-nums ${e.amountCents < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}
                >
                  {signedTaka(e.amountCents, taka)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
