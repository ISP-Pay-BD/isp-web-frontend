'use client';

import { useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Ban, Plus, ShieldOff, X } from 'lucide-react';
import { toast } from 'sonner';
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
import { WatchNav } from '../components/WatchNav';
import {
  useAddBlock,
  useBlockFlag,
  useBlocklist,
  useDismissFlag,
  useFraudFlags,
  useRemoveBlock,
} from '../hooks/useNetworkWatch';
import { flagStatusTone, severityTone, type BlockEntry, type FraudFlag } from '../types';
import { Can } from '@/lib/permissions';

const STATUSES = ['open', 'blocked', 'dismissed', 'all'] as const;

export function FraudPage() {
  const { t } = useLocale();
  const [status, setStatus] = useState<string>('open');
  const flags = useFraudFlags(status);
  const blocklist = useBlocklist();
  const dismiss = useDismissFlag();
  const blockFlag = useBlockFlag();
  const addBlock = useAddBlock();
  const removeBlock = useRemoveBlock();
  const [blocking, setBlocking] = useState<FraudFlag | null>(null);
  const [unblocking, setUnblocking] = useState<BlockEntry | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ kind: 'phone' as 'phone' | 'mac', value: '', reason: '', days: '' });

  const ruleLabel = (r: string) =>
    ({
      otp_phone: t('admin.networkWatch.rule.otpPhone', 'Too many codes for one phone'),
      otp_mac: t('admin.networkWatch.rule.otpMac', 'Too many codes from one device'),
      mac_many_phones: t('admin.networkWatch.rule.macManyPhones', 'Many phones on one device'),
      phone_many_macs: t('admin.networkWatch.rule.phoneManyMacs', 'One phone on many devices'),
      trial_farming: t('admin.networkWatch.rule.trialFarming', 'Trial farming at a spot'),
      payment_failures: t('admin.networkWatch.rule.paymentFailures', 'Failed payments in a row'),
    })[r] ?? r;

  const severityLabel = (s: FraudFlag['severity']) =>
    s === 'high'
      ? t('admin.networkWatch.severity.high', 'High')
      : s === 'medium'
        ? t('admin.networkWatch.severity.medium', 'Medium')
        : t('admin.networkWatch.severity.low', 'Low');

  const statusLabel = (s: string) =>
    s === 'open'
      ? t('admin.networkWatch.flag.open', 'Open')
      : s === 'blocked'
        ? t('admin.networkWatch.flag.blocked', 'Blocked')
        : s === 'dismissed'
          ? t('admin.networkWatch.flag.dismissed', 'Dismissed')
          : t('admin.networkWatch.all', 'All');

  const flagColumns = useMemo<LegacyColumnDef<FraudFlag, unknown>[]>(
    () => [
      {
        accessorKey: 'rule',
        header: t('admin.networkWatch.fraud.colRule', 'Rule'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-medium">{ruleLabel(row.original.rule)}</p>
            <p className="text-muted-foreground">{row.original.detail ?? ''}</p>
          </div>
        ),
      },
      {
        accessorKey: 'subject',
        header: t('admin.networkWatch.fraud.colSubject', 'Phone / device'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.subject}</span>,
      },
      {
        accessorKey: 'severity',
        header: t('admin.networkWatch.fraud.colSeverity', 'Severity'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={severityTone(row.original.severity)}>
            {severityLabel(row.original.severity)}
          </Badge>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.networkWatch.fraud.colStatus', 'Status'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={flagStatusTone(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'lastSeenAt',
        header: t('admin.networkWatch.fraud.colLastSeen', 'Last seen'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.lastSeenAt)}</span>,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'open' ? (
            <div className="flex justify-end gap-1.5">
              {row.original.subjectKind !== 'spot' ? (
                <Can code="NetworkWatch.Edit">
                  <Button size="sm" variant="destructive" onClick={() => setBlocking(row.original)}>
                    <Ban className="mr-1 h-3.5 w-3.5" />
                    {t('admin.networkWatch.fraud.block', 'Block')}
                  </Button>
                </Can>
              ) : null}
              <Can code="NetworkWatch.Edit">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    dismiss.mutate(row.original.id, {
                      onSuccess: () => toast.success(t('admin.networkWatch.fraud.dismissed', 'Flag dismissed')),
                    })
                  }
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  {t('admin.networkWatch.fraud.dismiss', 'Dismiss')}
                </Button>
              </Can>
            </div>
          ) : null,
      },
    ],
    // labels only depend on t; dismiss is stable enough for a cell callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const blockColumns = useMemo<LegacyColumnDef<BlockEntry, unknown>[]>(
    () => [
      {
        accessorKey: 'value',
        header: t('admin.networkWatch.fraud.colSubject', 'Phone / device'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-mono">{row.original.value}</p>
            <p className="text-muted-foreground">
              {row.original.kind === 'phone'
                ? t('admin.networkWatch.fraud.kindPhone', 'Phone')
                : t('admin.networkWatch.fraud.kindMac', 'Device MAC')}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'reason',
        header: t('admin.networkWatch.fraud.colReason', 'Reason'),
        cell: ({ row }) => <span className="text-xs">{row.original.reason ?? '—'}</span>,
      },
      {
        accessorKey: 'createdByName',
        header: t('admin.networkWatch.fraud.colBy', 'Blocked by'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.createdByName ?? '—'} · {when(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: t('admin.networkWatch.fraud.colUntil', 'Until'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.expiresAt
              ? when(row.original.expiresAt)
              : t('admin.networkWatch.fraud.forever', 'Until unblocked')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <Can code="NetworkWatch.Delete">
            <Button size="sm" variant="outline" onClick={() => setUnblocking(row.original)}>
              <ShieldOff className="mr-1 h-3.5 w-3.5" />
              {t('admin.networkWatch.fraud.unblock', 'Unblock')}
            </Button>
          </Can>
        ),
      },
    ],
    [t],
  );

  const submitAdd = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await addBlock.mutateAsync(form);
      toast.success(t('admin.networkWatch.fraud.blockedToast', 'Blocked'));
      setAdding(false);
      setForm({ kind: 'phone', value: '', reason: '', days: '' });
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkWatch.fraud.title', 'Guest Wi-Fi fraud')}
        subtitle={t(
          'admin.networkWatch.fraud.subtitle',
          'Code floods, trial farming and failed payments flagged by the rules. Blocked phones and devices cannot get a code or a trial.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Network watch', url: '/admin/network-watch' },
          { label: 'Fraud' },
        ]}
        actions={
          <Can code="NetworkWatch.Create">
            <Button onClick={() => setAdding(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.networkWatch.fraud.add', 'Block a phone or device')}
            </Button>
          </Can>
        }
      />
      <WatchNav />
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-sm font-semibold">{t('admin.networkWatch.fraud.flags', 'Flags')}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="nw-flag-status">{t('admin.networkWatch.fraud.colStatus', 'Status')}</Label>
            <Select
              value={status}
              onValueChange={(x) => setStatus(x ? String(x) : 'open')}
              items={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
            >
              <SelectTrigger id="nw-flag-status" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {statusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {flags.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.networkWatch.loadFailed', 'Could not load network watch')}
            description={flags.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => flags.refetch()}
          />
        ) : (
          <DataTable
            columns={flagColumns}
            data={flags.data ?? []}
            isLoading={flags.isLoading}
            getRowId={(r) => String(r.id)}
            searchPlaceholder={t('admin.networkWatch.fraud.search', 'Search phone or MAC...')}
            emptyTitle={t('admin.networkWatch.fraud.empty', 'No flags')}
            emptyDescription={t('admin.networkWatch.fraud.emptyDesc', 'Nothing suspicious right now.')}
          />
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{t('admin.networkWatch.fraud.blocklist', 'Blocklist')}</h2>
        <DataTable
          columns={blockColumns}
          data={blocklist.data ?? []}
          isLoading={blocklist.isLoading}
          getRowId={(r) => String(r.id)}
          emptyTitle={t('admin.networkWatch.fraud.blockEmpty', 'Nobody is blocked')}
          emptyDescription={t(
            'admin.networkWatch.fraud.blockEmptyDesc',
            'Block a phone or device from a flag, or add one by hand.',
          )}
        />
      </section>

      <ConfirmDialog
        open={!!blocking}
        onOpenChange={(o) => !o && setBlocking(null)}
        destructive
        title={t('admin.networkWatch.fraud.blockTitle', 'Block {subject}?', {
          subject: blocking?.subject ?? '',
        })}
        description={t(
          'admin.networkWatch.fraud.blockDesc',
          'They will not get a sign-in code or a free trial on any spot until unblocked.',
        )}
        confirmLabel={t('admin.networkWatch.fraud.block', 'Block')}
        onConfirm={async () => {
          if (!blocking) return;
          try {
            await blockFlag.mutateAsync({ id: blocking.id });
            toast.success(t('admin.networkWatch.fraud.blockedToast', 'Blocked'));
          } catch {
            // shown by the global mutation handler
          } finally {
            setBlocking(null);
          }
        }}
      />
      <ConfirmDialog
        open={!!unblocking}
        onOpenChange={(o) => !o && setUnblocking(null)}
        title={t('admin.networkWatch.fraud.unblockTitle', 'Unblock {subject}?', {
          subject: unblocking?.value ?? '',
        })}
        confirmLabel={t('admin.networkWatch.fraud.unblock', 'Unblock')}
        onConfirm={async () => {
          if (!unblocking) return;
          try {
            await removeBlock.mutateAsync(unblocking.id);
            toast.success(t('admin.networkWatch.fraud.unblocked', 'Unblocked'));
          } catch {
            // shown by the global mutation handler
          } finally {
            setUnblocking(null);
          }
        }}
      />
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <form onSubmit={submitAdd} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{t('admin.networkWatch.fraud.add', 'Block a phone or device')}</DialogTitle>
              <DialogDescription>
                {t(
                  'admin.networkWatch.fraud.addDesc',
                  'Blocked phones and devices cannot get a sign-in code or a free trial.',
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="nw-b-kind">{t('admin.networkWatch.fraud.kind', 'Type')}</Label>
              <Select
                value={form.kind}
                onValueChange={(x) => setForm((p) => ({ ...p, kind: x === 'mac' ? 'mac' : 'phone' }))}
                items={[
                  { value: 'phone', label: t('admin.networkWatch.fraud.kindPhone', 'Phone') },
                  { value: 'mac', label: t('admin.networkWatch.fraud.kindMac', 'Device MAC') },
                ]}
              >
                <SelectTrigger id="nw-b-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="phone">{t('admin.networkWatch.fraud.kindPhone', 'Phone')}</SelectItem>
                  <SelectItem value="mac">{t('admin.networkWatch.fraud.kindMac', 'Device MAC')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nw-b-value">{t('admin.networkWatch.fraud.value', 'Number or MAC')}</Label>
              <Input
                id="nw-b-value"
                required
                className="font-mono"
                placeholder={form.kind === 'phone' ? '01712345678' : 'AA:BB:CC:DD:EE:FF'}
                value={form.value}
                onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nw-b-reason">{t('admin.networkWatch.fraud.colReason', 'Reason')}</Label>
              <Input
                id="nw-b-reason"
                maxLength={255}
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nw-b-days">{t('admin.networkWatch.fraud.days', 'Days (empty = until unblocked)')}</Label>
              <Input
                id="nw-b-days"
                type="number"
                min={1}
                max={3650}
                className="w-32"
                value={form.days}
                onChange={(e) => setForm((p) => ({ ...p, days: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                {t('common.cancel', 'Cancel')}
              </Button>
              <Button type="submit" variant="destructive" disabled={addBlock.isPending}>
                {t('admin.networkWatch.fraud.block', 'Block')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
