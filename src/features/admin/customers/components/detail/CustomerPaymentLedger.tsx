'use client';

import Link from 'next/link';
import { Receipt, CreditCard, Printer } from 'lucide-react';
import type { CustomerDetail, CustomerPayment } from '../../types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from '@/i18n/locale-context';
import { customerStatusLabel } from '../../lib/labels';
import { ymd } from './detail-format';
import { Can } from '@/components/shared/Can';

/** Bottom full-width payments ledger. */
export function CustomerPaymentLedger({ customer, payments }: { customer: CustomerDetail; payments: CustomerPayment[] }) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-foreground flex items-center gap-2 text-base font-semibold">
              <Receipt className="text-primary h-4 w-4" />
              {t('admin.customers.detail.ledger', 'Payment Ledger ({n})', {
                n: customer.paymentsSummary.totalCount,
              })}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('admin.customers.detail.collected', 'Collected')}{' '}
              <CurrencyDisplay
                amount={customer.paymentsSummary.successfulAmount}
                className="inline"
              />
              {customer.paymentsSummary.pendingAmount > 0 && (
                <>
                  {' · '}
                  {t('admin.customers.detail.pendingLower', 'pending')}{' '}
                  <CurrencyDisplay
                    amount={customer.paymentsSummary.pendingAmount}
                    className="inline"
                  />
                </>
              )}
              {customer.paymentsSummary.totalCount > payments.length &&
                ` · ${t('admin.customers.detail.showingLatest', 'showing the latest {n}', { n: payments.length })}`}
            </CardDescription>
          </div>
          <Can code="Payments.Collect">
            <Button
              size="sm"
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 text-xs font-semibold"
              render={<Link href={`/admin/customer-payments/new?customerId=${customer.id}`} />}
            >
              <CreditCard className="h-3.5 w-3.5" />{' '}
              {t('admin.customers.detail.recordPayment', 'Record Payment')}
            </Button>
          </Can>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {payments.length === 0 ? (
          <EmptyState
            title={t('admin.customers.detail.noReceipts', 'No payment receipts')}
            description={t(
              'admin.customers.detail.noReceiptsHint',
              'No payments recorded for this customer yet.',
            )}
          />
        ) : (
          <div className="divide-border/40 divide-y">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="text-foreground flex items-center gap-2 font-mono text-sm font-bold">
                    {p.invoiceNo}
                    {p.method && (
                      <Badge
                        variant="outline"
                        className="border-border/60 font-mono text-xs uppercase"
                      >
                        {p.method}
                      </Badge>
                    )}
                  </div>
                  <div className="text-muted-foreground font-mono text-xs">
                    {p.month ? `${p.month} · ` : ''}
                    {t('admin.customers.detail.date', 'Date')}: {ymd(p.paidAt)}
                    {p.receivedBy
                      ? ` · ${t('admin.customers.detail.by', 'by {name}', { name: p.receivedBy })}`
                      : ''}
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center">
                  <div className="text-right">
                    <div className="text-foreground font-mono text-sm font-bold">
                      <CurrencyDisplay amount={p.amountBdt} />
                    </div>
                    <StatusBadge
                      status={p.status === 'successful' ? 'paid' : p.status || 'pending'}
                      label={customerStatusLabel(t, p.status || 'pending')}
                    />
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="border-border/70 text-foreground hover:border-primary/50 h-8 text-xs"
                    render={<Link href={`/admin/customer-payments/${p.id}/pos`} />}
                  >
                    <Printer className="text-primary mr-1 h-3 w-3" />{' '}
                    {t('admin.customers.detail.receipt', 'Receipt')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
