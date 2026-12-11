'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { GuestNav } from '../components/GuestNav';
import { SendByBkashButton } from '@/features/admin/guest-payments/components/SendByBkashButton';
import { useDecidePayout, useGuestPayouts } from '../hooks/useGuestWifi';
import { purchaseTone, taka, type GuestPayout } from '../types';

const ALL = 'all';

export function GuestPayoutsPage() {
  const { t } = useLocale();
  const [status, setStatus] = useState('requested');
  const payouts = useGuestPayouts(status);
  const decide = useDecidePayout();
  const [deciding, setDeciding] = useState<{ payout: GuestPayout; approve: boolean } | null>(null);
  const [reference, setReference] = useState('');

  useEffect(() => {
    if (deciding) setReference('');
  }, [deciding]);

  const statusLabel = (s: GuestPayout['status']) =>
    s === 'requested'
      ? t('admin.guestWifi.payouts.requested', 'Requested')
      : s === 'paid'
        ? t('admin.guestWifi.payouts.paid', 'Paid')
        : t('admin.guestWifi.payouts.rejected', 'Rejected');

  const methodLabel = (m: GuestPayout['method']) =>
    m === 'bkash'
      ? t('admin.guestWifi.payouts.bkash', 'bKash')
      : t('admin.guestWifi.payouts.billCredit', 'Bill credit');

  const columns = useMemo<LegacyColumnDef<GuestPayout, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.guestWifi.payouts.colWhen', 'Asked'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'ownerName',
        header: t('admin.guestWifi.payouts.colOwner', 'Owner'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-sm font-medium">
            {row.original.ownerName ?? `#${row.original.ownerCustomerId}`}
          </span>
        ),
      },
      {
        accessorKey: 'amountCents',
        header: t('admin.guestWifi.payouts.colAmount', 'Amount'),
        cell: ({ row }) => (
          <span className="font-mono text-sm tabular-nums">{taka(row.original.amountCents)}</span>
        ),
      },
      {
        accessorKey: 'method',
        header: t('admin.guestWifi.payouts.colMethod', 'Method'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{methodLabel(row.original.method)}</p>
            {row.original.account ? (
              <p className="text-muted-foreground font-mono">{row.original.account}</p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestWifi.payouts.colStatus', 'Status'),
        cell: ({ row }) => (
          <div className="text-xs">
            <Badge variant="outline" tone={purchaseTone(row.original.status)}>
              {statusLabel(row.original.status)}
            </Badge>
            {row.original.reference ? (
              <p className="text-muted-foreground mt-0.5 font-mono">{row.original.reference}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'requested' ? (
            <div className="flex justify-end gap-1">
              {row.original.method === 'bkash' && row.original.account ? (
                <SendByBkashButton payoutId={row.original.id} />
              ) : null}
              <Can code="GuestPayouts.Approve">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('admin.guestWifi.payouts.approve', 'Mark paid')}
                  onClick={() => setDeciding({ payout: row.original, approve: true })}
                >
                  <Check className="h-4 w-4 text-emerald-600" />
                </Button>
              </Can>
              <Can code="GuestPayouts.Approve">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('admin.guestWifi.payouts.reject', 'Reject')}
                  onClick={() => setDeciding({ payout: row.original, approve: false })}
                >
                  <X className="text-destructive h-4 w-4" />
                </Button>
              </Can>
            </div>
          ) : null,
      },
    ],
    // statusLabel/methodLabel only depend on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const confirm = async () => {
    if (!deciding) return;
    try {
      await decide.mutateAsync({
        id: deciding.payout.id,
        approve: deciding.approve,
        reference,
      });
      toast.success(
        deciding.approve
          ? t('admin.guestWifi.payouts.approvedToast', 'Payout marked as paid')
          : t('admin.guestWifi.payouts.rejectedToast', 'Payout rejected, balance returned'),
      );
      setDeciding(null);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.payouts.title', 'Owner payouts')}
        subtitle={t(
          'admin.guestWifi.payouts.subtitle',
          'Spot owners ask for their share of guest sales here. Pay them, then mark the request paid.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Payouts' },
        ]}
      />
      <GuestNav />
      <div className="space-y-1.5">
        <Label htmlFor="p-status">{t('admin.guestWifi.payouts.colStatus', 'Status')}</Label>
        <Select
          value={status || ALL}
          onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
          items={[
            { value: ALL, label: t('admin.guestWifi.all', 'All') },
            ...(['requested', 'paid', 'rejected'] as const).map((s) => ({
              value: s,
              label: statusLabel(s),
            })),
          ]}
        >
          <SelectTrigger id="p-status" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('admin.guestWifi.all', 'All')}</SelectItem>
            <SelectItem value="requested">
              {t('admin.guestWifi.payouts.requested', 'Requested')}
            </SelectItem>
            <SelectItem value="paid">{t('admin.guestWifi.payouts.paid', 'Paid')}</SelectItem>
            <SelectItem value="rejected">
              {t('admin.guestWifi.payouts.rejected', 'Rejected')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      {payouts.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={payouts.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => payouts.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={payouts.data ?? []}
          isLoading={payouts.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestWifi.payouts.search', 'Search owner...')}
          emptyTitle={t('admin.guestWifi.payouts.empty', 'No payout requests')}
          emptyDescription={t(
            'admin.guestWifi.payouts.emptyDesc',
            'Owners ask for payouts from their customer portal.',
          )}
        />
      )}
      <Dialog open={deciding !== null} onOpenChange={(o) => !o && setDeciding(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {deciding?.approve
                ? t('admin.guestWifi.payouts.approveTitle', 'Mark {amount} as paid?', {
                    amount: taka(deciding?.payout.amountCents ?? 0),
                  })
                : t('admin.guestWifi.payouts.rejectTitle', 'Reject this payout?')}
            </DialogTitle>
            <DialogDescription>
              {deciding?.approve
                ? t(
                    'admin.guestWifi.payouts.approveHint',
                    'Send the money first. For bill credit, add it to the customer’s balance.',
                  )
                : t(
                    'admin.guestWifi.payouts.rejectHint',
                    'The amount goes back to the owner’s guest Wi-Fi balance.',
                  )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="p-ref">
              {deciding?.approve
                ? t('admin.guestWifi.payouts.reference', 'bKash TrxID or note')
                : t('admin.guestWifi.payouts.reason', 'Reason')}
            </Label>
            <Input
              id="p-ref"
              maxLength={128}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeciding(null)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant={deciding?.approve ? 'default' : 'destructive'}
              disabled={decide.isPending}
              onClick={confirm}
            >
              {deciding?.approve
                ? t('admin.guestWifi.payouts.approve', 'Mark paid')
                : t('admin.guestWifi.payouts.reject', 'Reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
