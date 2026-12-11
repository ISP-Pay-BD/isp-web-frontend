'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { BookOpen, HandCoins, Pencil, Plus, Store, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { taka } from '@/features/admin/guest-wifi/types';
import {
  AssignBatchDialog,
  ResellerDialog,
  ResellerLedgerDialog,
  ResellerPayoutDialog,
} from '../components/ResellerDialogs';
import {
  useDeleteReseller,
  useResellerPayouts,
  useResellers,
  useSettleResellerPayout,
  useVoucherBatches,
} from '../hooks/useGuestPayments';
import { moneyStatusTone, when } from '../lib';
import type { Reseller, ResellerPayout, VoucherBatchStats } from '../types';

type Translate = ReturnType<typeof useLocale>['t'];

function payoutStatusLabel(t: Translate, s: ResellerPayout['status']): string {
  if (s === 'paid') return t('admin.guestPay.payouts.paid', 'Paid');
  if (s === 'pending') return t('admin.guestPay.payouts.pending', 'To pay');
  return t('admin.guestPay.payouts.cancelled', 'Cancelled');
}

/** Shops that sell voucher cards: batches, commission and payouts. */
export function GuestResellersPage() {
  const { t } = useLocale();
  const resellers = useResellers();
  const batches = useVoucherBatches();
  const payouts = useResellerPayouts('');
  const remove = useDeleteReseller();
  const settle = useSettleResellerPayout();

  const [editing, setEditing] = useState<Reseller | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Reseller | null>(null);
  const [paying, setPaying] = useState<Reseller | null>(null);
  const [ledgerOf, setLedgerOf] = useState<Reseller | null>(null);
  const [assigning, setAssigning] = useState<VoucherBatchStats | null>(null);
  const [deciding, setDeciding] = useState<{
    payout: ResellerPayout;
    action: 'paid' | 'cancel';
  } | null>(null);
  const [reference, setReference] = useState('');

  const resellerColumns = useMemo<LegacyColumnDef<Reseller, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.guestPay.resellers.colName', 'Shop'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="min-w-0">
            <span className="block text-sm font-medium">{row.original.name}</span>
            <span className="text-muted-foreground block font-mono text-xs">
              {row.original.phone ?? ''}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'commissionPercent',
        header: t('admin.guestPay.resellers.colPercent', 'Commission'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.commissionPercent}%</span>
        ),
      },
      {
        accessorKey: 'vouchersSold',
        header: t('admin.guestPay.resellers.colSold', 'Sold / given'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.vouchersSold} / {row.original.vouchersAssigned}
          </span>
        ),
      },
      {
        accessorKey: 'earnedCents',
        header: t('admin.guestPay.resellers.colEarned', 'Earned'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{taka(row.original.earnedCents)}</span>
        ),
      },
      {
        accessorKey: 'balanceCents',
        header: t('admin.guestPay.resellers.colBalance', 'To pay'),
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold">{taka(row.original.balanceCents)}</span>
        ),
      },
      {
        accessorKey: 'active',
        header: t('admin.guestPay.resellers.colActive', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.active ? 'success' : 'neutral'}>
            {row.original.active ? t('admin.guestPay.on', 'On') : t('admin.guestPay.off', 'Off')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Can code="GuestPayouts.Approve">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('admin.guestPay.resellers.pay', 'Pay commission')}
                disabled={row.original.balanceCents <= 0}
                onClick={() => setPaying(row.original)}
              >
                <HandCoins className="h-4 w-4" />
              </Button>
            </Can>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('admin.guestPay.resellers.ledger', 'Ledger')}
              onClick={() => setLedgerOf(row.original)}
            >
              <BookOpen className="h-4 w-4" />
            </Button>
            <Can code="GuestPayouts.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.edit', 'Edit')}
                onClick={() => {
                  setEditing(row.original);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Can>
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('common.delete', 'Delete')}
                onClick={() => setDeleting(row.original)}
              >
                <Trash2 className="text-destructive h-4 w-4" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [t],
  );

  const batchColumns = useMemo<LegacyColumnDef<VoucherBatchStats, unknown>[]>(
    () => [
      {
        accessorKey: 'batchId',
        header: t('admin.guestPay.batches.colBatch', 'Batch'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="min-w-0">
            <span className="block font-mono text-sm">{row.original.batchId}</span>
            <span className="text-muted-foreground block text-xs">
              {row.original.planName ?? ''}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'sold',
        header: t('admin.guestPay.batches.colSales', 'Used / unused / void'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.sold} / {row.original.unused} / {row.original.voided}
          </span>
        ),
      },
      {
        accessorKey: 'soldCents',
        header: t('admin.guestPay.batches.colSold', 'Sold value'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{taka(row.original.soldCents)}</span>
        ),
      },
      {
        accessorKey: 'resellerName',
        header: t('admin.guestPay.batches.reseller', 'Reseller'),
        cell: ({ row }) =>
          row.original.resellerName ? (
            <span className="text-xs">
              {row.original.resellerName} · {row.original.commissionPercent}%
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">
              {t('admin.guestPay.batches.unassigned', 'Not given out')}
            </span>
          ),
      },
      {
        accessorKey: 'commissionCents',
        header: t('admin.guestPay.batches.colCommission', 'Commission'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{taka(row.original.commissionCents)}</span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Can code="GuestPayouts.Configure">
              <Button variant="outline" size="sm" onClick={() => setAssigning(row.original)}>
                <Store className="mr-1.5 h-3.5 w-3.5" />
                {t('admin.guestPay.batches.assign', 'Assign')}
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [t],
  );

  const payoutColumns = useMemo<LegacyColumnDef<ResellerPayout, unknown>[]>(
    () => [
      {
        accessorKey: 'resellerName',
        header: t('admin.guestPay.resellers.colName', 'Shop'),
        enableHiding: false,
        cell: ({ row }) => <span className="text-sm">{row.original.resellerName ?? '—'}</span>,
      },
      {
        accessorKey: 'amountCents',
        header: t('admin.guestPay.payouts.amountCol', 'Amount'),
        cell: ({ row }) => (
          <span className="font-mono text-sm">
            {taka(row.original.amountCents)} · {row.original.method}
          </span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: t('admin.guestPay.payouts.colDate', 'Created (UTC)'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{when(row.original.createdAt)}</span>
        ),
      },
      {
        accessorKey: 'reference',
        header: t('admin.guestPay.payouts.reference', 'Reference'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.reference ?? '—'}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestPay.resellers.colActive', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={moneyStatusTone(row.original.status)}>
            {payoutStatusLabel(t, row.original.status)}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'pending' ? (
            <div className="flex justify-end gap-1">
              <Can code="GuestPayouts.Approve">
                <Button
                  size="sm"
                  onClick={() => {
                    setReference('');
                    setDeciding({ payout: row.original, action: 'paid' });
                  }}
                >
                  {t('admin.guestPay.payouts.markPaid', 'Mark paid')}
                </Button>
              </Can>
              <Can code="GuestPayouts.Approve">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReference('');
                    setDeciding({ payout: row.original, action: 'cancel' });
                  }}
                >
                  {t('admin.guestPay.payouts.cancel', 'Cancel')}
                </Button>
              </Can>
            </div>
          ) : null,
      },
    ],
    [t],
  );

  const loadError = resellers.error ?? batches.error ?? payouts.error;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestPay.resellers.title', 'Voucher resellers')}
        subtitle={t(
          'admin.guestPay.resellers.subtitle',
          'Give voucher batches to shops. A shop earns its commission every time one of its vouchers is used.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Resellers' },
        ]}
        actions={
          <Can code="GuestPayouts.Configure">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.guestPay.resellers.add', 'Add reseller')}
            </Button>
          </Can>
        }
      />
      <GuestNav />

      {loadError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestPay.loadFailed', 'Could not load this page')}
          description={loadError.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => {
            void resellers.refetch();
            void batches.refetch();
            void payouts.refetch();
          }}
        />
      ) : (
        <Tabs defaultValue="resellers">
          <TabsList>
            <TabsTrigger value="resellers">
              {t('admin.guestPay.resellers.tab', 'Shops')}
            </TabsTrigger>
            <TabsTrigger value="batches">
              {t('admin.guestPay.batches.tab', 'Voucher batches')}
            </TabsTrigger>
            <TabsTrigger value="payouts">
              {t('admin.guestPay.payouts.tab', 'Commission payouts')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="resellers" className="pt-4">
            <DataTable
              columns={resellerColumns}
              data={resellers.data ?? []}
              isLoading={resellers.isLoading}
              getRowId={(r) => String(r.id)}
              searchPlaceholder={t('admin.guestPay.resellers.search', 'Search shops...')}
              emptyTitle={t('admin.guestPay.resellers.empty', 'No resellers yet')}
              emptyDescription={t(
                'admin.guestPay.resellers.emptyDesc',
                'Add the shops that sell your printed voucher cards.',
              )}
            />
          </TabsContent>
          <TabsContent value="batches" className="pt-4">
            <DataTable
              columns={batchColumns}
              data={batches.data ?? []}
              isLoading={batches.isLoading}
              getRowId={(r) => r.batchId}
              searchPlaceholder={t('admin.guestPay.batches.search', 'Search batches...')}
              emptyTitle={t('admin.guestPay.batches.empty', 'No voucher batches')}
              emptyDescription={t(
                'admin.guestPay.batches.emptyDesc',
                'Generate vouchers on the Vouchers page first.',
              )}
            />
          </TabsContent>
          <TabsContent value="payouts" className="pt-4">
            <DataTable
              columns={payoutColumns}
              data={payouts.data ?? []}
              isLoading={payouts.isLoading}
              getRowId={(r) => String(r.id)}
              searchPlaceholder={t('admin.guestPay.payouts.search', 'Search payouts...')}
              emptyTitle={t('admin.guestPay.payouts.empty', 'No commission payouts')}
              emptyDescription={t(
                'admin.guestPay.payouts.emptyDesc',
                'Use the coin button next to a shop to pay its balance.',
              )}
            />
          </TabsContent>
        </Tabs>
      )}

      <ResellerDialog open={formOpen} onOpenChange={setFormOpen} reseller={editing} />
      <ResellerPayoutDialog reseller={paying} onOpenChange={(o) => !o && setPaying(null)} />
      <ResellerLedgerDialog reseller={ledgerOf} onOpenChange={(o) => !o && setLedgerOf(null)} />
      <AssignBatchDialog
        batch={assigning}
        resellers={resellers.data ?? []}
        onOpenChange={(o) => !o && setAssigning(null)}
      />

      <Dialog open={deciding !== null} onOpenChange={(o) => !o && setDeciding(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>
              {deciding?.action === 'paid'
                ? t('admin.guestPay.payouts.paidTitle', 'Mark {amount} as paid?', {
                    amount: taka(deciding?.payout.amountCents ?? 0),
                  })
                : t(
                    'admin.guestPay.payouts.cancelTitle',
                    'Cancel this payout? The amount goes back to the balance.',
                  )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="rp-ref">{t('admin.guestPay.payouts.reference', 'Reference')}</Label>
            <Input
              id="rp-ref"
              placeholder={t('admin.guestPay.payouts.referenceHint', 'bKash trx id, receipt no…')}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeciding(null)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant={deciding?.action === 'paid' ? 'default' : 'destructive'}
              disabled={settle.isPending}
              onClick={() => {
                if (!deciding) return;
                settle.mutate(
                  { id: deciding.payout.id, action: deciding.action, reference },
                  {
                    onSuccess: () =>
                      toast.success(
                        deciding.action === 'paid'
                          ? t('admin.guestPay.payouts.markedPaid', 'Payout marked paid')
                          : t('admin.guestPay.payouts.cancelled', 'Cancelled'),
                      ),
                  },
                );
                setDeciding(null);
              }}
            >
              {t('common.confirm', 'Confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.guestPay.resellers.deleteTitle', 'Delete this reseller?')}
        description={t(
          'admin.guestPay.resellers.deleteDesc',
          'A shop with batches or commission is switched off instead of deleted.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () =>
              toast.success(t('admin.guestPay.resellers.deleted', 'Reseller removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
