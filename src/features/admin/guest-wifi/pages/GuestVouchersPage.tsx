'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Ban, Copy, Download, Plus } from 'lucide-react';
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
import { downloadCsv } from '@/features/admin/hotspot/utils';
import { GuestNav } from '../components/GuestNav';
import {
  useCreateVouchers,
  useGuestPlans,
  useGuestVouchers,
  useVoidVoucher,
} from '../hooks/useGuestWifi';
import { voucherCount } from '../schemas/guest.schema';
import { duration, purchaseTone, taka, type GuestPurchase } from '../types';

const ALL = 'all';

function GenerateDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone: (batchId: string, codes: string[]) => void;
}) {
  const { t } = useLocale();
  const plans = useGuestPlans();
  const create = useCreateVouchers();
  const [planId, setPlanId] = useState('');
  const [count, setCount] = useState('20');
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = voucherCount(count);
    if (!planId) {
      setError(t('admin.guestWifi.vouchers.pickPlan', 'Pick a plan'));
      return;
    }
    if (n === null) {
      setError(t('admin.guestWifi.vouchers.countRange', 'Count must be 1 to 500'));
      return;
    }
    setError(null);
    try {
      const r = await create.mutateAsync({ planId: Number(planId), count: n });
      toast.success(
        t('admin.guestWifi.vouchers.created', '{n} vouchers created', {
          n: String(r.codes.length),
        }),
      );
      onOpenChange(false);
      onDone(r.batchId, r.codes);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t('admin.guestWifi.vouchers.generate', 'Print vouchers')}</DialogTitle>
          <DialogDescription>
            {t(
              'admin.guestWifi.vouchers.generateHint',
              'Each code gives one pass of the plan. Sell the printed cards in shops; the money stays with the ISP.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="v-plan">{t('admin.guestWifi.vouchers.plan', 'Plan')}</Label>
            <Select
              value={planId}
              onValueChange={(x) => setPlanId(x ? String(x) : '')}
              items={(plans.data ?? [])
                .filter((p) => p.active)
                .map((p) => ({
                  value: String(p.id),
                  label: `${p.name} · ${duration(p.durationMinutes)} · ${taka(p.priceCents)}`,
                }))}
            >
              <SelectTrigger id="v-plan">
                <SelectValue placeholder={t('admin.guestWifi.vouchers.pickPlan', 'Pick a plan')} />
              </SelectTrigger>
              <SelectContent>
                {(plans.data ?? [])
                  .filter((p) => p.active)
                  .map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name} · {duration(p.durationMinutes)} · {taka(p.priceCents)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-count">
              {t('admin.guestWifi.vouchers.count', 'How many (1–500)')}
            </Label>
            <Input
              id="v-count"
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
          {error ? <p className="text-destructive text-xs">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {t('admin.guestWifi.vouchers.create', 'Create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function GuestVouchersPage() {
  const { t } = useLocale();
  const [batchId, setBatchId] = useState('');
  const [status, setStatus] = useState('');
  const vouchers = useGuestVouchers({ batchId: batchId.trim(), status });
  const voidVoucher = useVoidVoucher();
  const [genOpen, setGenOpen] = useState(false);
  const [voiding, setVoiding] = useState<GuestPurchase | null>(null);
  const [fresh, setFresh] = useState<{ batchId: string; codes: string[] } | null>(null);

  const statusLabel = (s: GuestPurchase['status']) =>
    s === 'unused'
      ? t('admin.guestWifi.status.unused', 'Unused')
      : s === 'active'
        ? t('admin.guestWifi.status.active', 'In use')
        : s === 'expired'
          ? t('admin.guestWifi.status.expired', 'Used up')
          : s === 'void'
            ? t('admin.guestWifi.status.void', 'Void')
            : s === 'pending'
              ? t('admin.guestWifi.status.pending', 'Waiting for payment')
              : t('admin.guestWifi.status.cancelled', 'Cancelled');

  const columns = useMemo<LegacyColumnDef<GuestPurchase, unknown>[]>(
    () => [
      {
        accessorKey: 'voucherCode',
        header: t('admin.guestWifi.vouchers.colCode', 'Code'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="font-mono text-sm tracking-wider">
            {row.original.voucherCode ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'planName',
        header: t('admin.guestWifi.vouchers.colPlan', 'Plan'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p>{row.original.planName ?? '—'}</p>
            <p className="text-muted-foreground">
              {duration(row.original.durationMinutes)} · {taka(row.original.amountCents)}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestWifi.vouchers.colStatus', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={purchaseTone(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'phone',
        header: t('admin.guestWifi.vouchers.colUsedBy', 'Used by'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-mono">{row.original.phone ?? '—'}</p>
            {row.original.spotName ? (
              <p className="text-muted-foreground">{row.original.spotName}</p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'batchId',
        header: t('admin.guestWifi.vouchers.colBatch', 'Batch'),
        cell: ({ row }) => (
          <button
            type="button"
            className="text-primary font-mono text-xs hover:underline"
            onClick={() => setBatchId(row.original.batchId ?? '')}
          >
            {row.original.batchId ?? '—'}
          </button>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: t('admin.guestWifi.vouchers.colCreated', 'Created'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.createdAt)}</span>,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'unused' ? (
            <div className="flex justify-end">
              <Can code="GuestVouchers.Generate">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('admin.guestWifi.vouchers.void', 'Void')}
                  onClick={() => setVoiding(row.original)}
                >
                  <Ban className="text-destructive h-4 w-4" />
                </Button>
              </Can>
            </div>
          ) : null,
      },
    ],
    // statusLabel only depends on t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const exportCsv = () => {
    const rows = vouchers.data ?? [];
    downloadCsv(
      `guest-vouchers${batchId ? `-${batchId}` : ''}.csv`,
      ['code', 'plan', 'minutes', 'price', 'status', 'batch', 'phone', 'created'],
      rows.map((r) => [
        r.voucherCode ?? '',
        r.planName ?? '',
        r.durationMinutes,
        (r.amountCents / 100).toFixed(2),
        r.status,
        r.batchId ?? '',
        r.phone ?? '',
        r.createdAt,
      ]),
    );
  };

  const copyFresh = async () => {
    if (!fresh) return;
    try {
      await navigator.clipboard.writeText(fresh.codes.join('\n'));
      toast.success(t('admin.guestWifi.vouchers.copied', 'Codes copied'));
    } catch {
      toast.error(t('admin.guestWifi.vouchers.copyFailed', 'Could not copy'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestWifi.vouchers.title', 'Guest vouchers')}
        subtitle={t(
          'admin.guestWifi.vouchers.subtitle',
          'Printed codes guests type on the sign-in page instead of paying with bKash.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Vouchers' },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportCsv} disabled={!vouchers.data?.length}>
              <Download className="mr-1.5 h-4 w-4" />
              {t('admin.guestWifi.exportCsv', 'Export CSV')}
            </Button>
            <Can code="GuestVouchers.Generate">
              <Button onClick={() => setGenOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t('admin.guestWifi.vouchers.generate', 'Print vouchers')}
              </Button>
            </Can>
          </div>
        }
      />
      <GuestNav />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="v-batch">{t('admin.guestWifi.vouchers.batch', 'Batch')}</Label>
          <Input
            id="v-batch"
            className="w-48 font-mono"
            value={batchId}
            placeholder={t('admin.guestWifi.vouchers.allBatches', 'All batches')}
            onChange={(e) => setBatchId(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="v-status">{t('admin.guestWifi.vouchers.colStatus', 'Status')}</Label>
          <Select
            value={status || ALL}
            onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
            items={[
              { value: ALL, label: t('admin.guestWifi.all', 'All') },
              ...(['unused', 'active', 'expired', 'void'] as const).map((s) => ({
                value: s,
                label: statusLabel(s),
              })),
            ]}
          >
            <SelectTrigger id="v-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('admin.guestWifi.all', 'All')}</SelectItem>
              <SelectItem value="unused">{t('admin.guestWifi.status.unused', 'Unused')}</SelectItem>
              <SelectItem value="active">{t('admin.guestWifi.status.active', 'In use')}</SelectItem>
              <SelectItem value="expired">
                {t('admin.guestWifi.status.expired', 'Used up')}
              </SelectItem>
              <SelectItem value="void">{t('admin.guestWifi.status.void', 'Void')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {vouchers.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={vouchers.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => vouchers.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={vouchers.data ?? []}
          isLoading={vouchers.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestWifi.vouchers.search', 'Search code or phone...')}
          emptyTitle={t('admin.guestWifi.vouchers.empty', 'No vouchers')}
          emptyDescription={t(
            'admin.guestWifi.vouchers.emptyDesc',
            'Print a batch of vouchers from a plan to sell them offline.',
          )}
        />
      )}
      <GenerateDialog
        open={genOpen}
        onOpenChange={setGenOpen}
        onDone={(id, codes) => {
          setBatchId(id);
          setFresh({ batchId: id, codes });
        }}
      />
      <Dialog open={fresh !== null} onOpenChange={(o) => !o && setFresh(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {t('admin.guestWifi.vouchers.freshTitle', 'Batch {batch}', {
                batch: fresh?.batchId ?? '',
              })}
            </DialogTitle>
            <DialogDescription>
              {t(
                'admin.guestWifi.vouchers.freshHint',
                'Copy the codes or export the batch as CSV to print.',
              )}
            </DialogDescription>
          </DialogHeader>
          <pre className="bg-muted max-h-72 overflow-auto rounded-lg p-3 font-mono text-sm leading-6 tracking-wider">
            {fresh?.codes.join('\n')}
          </pre>
          <DialogFooter>
            <Button variant="outline" onClick={copyFresh}>
              <Copy className="mr-1.5 h-4 w-4" />
              {t('admin.guestWifi.vouchers.copy', 'Copy codes')}
            </Button>
            <Button onClick={() => setFresh(null)}>{t('common.close', 'Close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={voiding !== null}
        onOpenChange={(o) => !o && setVoiding(null)}
        title={t('admin.guestWifi.vouchers.voidTitle', 'Void this voucher?')}
        description={t(
          'admin.guestWifi.vouchers.voidDesc',
          'Code {code} will stop working. This cannot be undone.',
          { code: voiding?.voucherCode ?? '' },
        )}
        confirmLabel={t('admin.guestWifi.vouchers.void', 'Void')}
        destructive
        onConfirm={() => {
          if (!voiding) return;
          voidVoucher.mutate(voiding.id, {
            onSuccess: () => toast.success(t('admin.guestWifi.vouchers.voided', 'Voucher voided')),
          });
          setVoiding(null);
        }}
      />
    </div>
  );
}
