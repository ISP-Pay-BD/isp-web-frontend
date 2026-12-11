'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { taka } from '@/features/admin/guest-wifi/types';
import {
  usePayoutSettings,
  usePayoutTransfers,
  useSavePayoutSettings,
  useSendPayout,
} from '../hooks/useGuestPayments';
import {
  moneyStatusTone,
  payoutSettingsToForm,
  validatePayoutSettings,
  when,
  type PayoutSettingsForm,
} from '../lib';
import type { PayoutTransfer, TransferStatus } from '../types';

const ALL = '__all__';

type Translate = ReturnType<typeof useLocale>['t'];

function transferLabel(t: Translate, s: TransferStatus): string {
  if (s === 'sent') return t('admin.guestPay.auto.sent', 'Sent');
  if (s === 'queued') return t('admin.guestPay.auto.queued', 'Queued');
  if (s === 'failed') return t('admin.guestPay.auto.failed', 'Will retry');
  if (s === 'sending') return t('admin.guestPay.auto.sending', 'Sending');
  if (s === 'unknown') return t('admin.guestPay.auto.unknown', 'Check the bKash panel');
  return t('admin.guestPay.auto.manual', 'Needs a person');
}

/** Automatic bKash payouts of spot owners' guest Wi-Fi earnings. */
export function GuestAutoPayoutPage() {
  const { t, te } = useLocale();
  const settings = usePayoutSettings();
  const save = useSavePayoutSettings();
  const send = useSendPayout();
  const [status, setStatus] = useState('');
  const transfers = usePayoutTransfers(status);
  const [v, setV] = useState<PayoutSettingsForm>(() => payoutSettingsToForm(undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings.data) setV(payoutSettingsToForm(settings.data));
  }, [settings.data]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validatePayoutSettings(v);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await save.mutateAsync(v);
      toast.success(t('admin.guestPay.auto.saved', 'Payout settings saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  const columns = useMemo<LegacyColumnDef<PayoutTransfer, unknown>[]>(
    () => [
      {
        accessorKey: 'ownerName',
        header: t('admin.guestPay.auto.colOwner', 'Spot owner'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="min-w-0">
            <span className="block text-sm">
              {row.original.ownerName ?? `#${row.original.ownerCustomerId}`}
            </span>
            <span className="text-muted-foreground block font-mono text-xs">
              {row.original.account ?? ''}
            </span>
          </span>
        ),
      },
      {
        accessorKey: 'amountCents',
        header: t('admin.guestPay.auto.colAmount', 'Amount'),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{taka(row.original.amountCents)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.guestPay.auto.colStatus', 'Transfer'),
        cell: ({ row }) => (
          <span className="flex flex-wrap items-center gap-1">
            <Badge variant="outline" tone={moneyStatusTone(row.original.status)}>
              {transferLabel(t, row.original.status)}
            </Badge>
            {row.original.mock ? (
              <Badge variant="outline" tone="info">
                {t('admin.guestPay.auto.mock', 'Test mode')}
              </Badge>
            ) : null}
          </span>
        ),
      },
      {
        accessorKey: 'attempts',
        header: t('admin.guestPay.auto.colAttempts', 'Tries'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.attempts}</span>,
      },
      {
        accessorKey: 'reference',
        header: t('admin.guestPay.auto.colResult', 'Result'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.reference ? (
              <span className="font-mono">{row.original.reference}</span>
            ) : (
              <span className="text-muted-foreground">{row.original.lastError ?? '—'}</span>
            )}
            {row.original.status === 'failed' && row.original.nextAttemptAt ? (
              <span className="text-muted-foreground block">
                {t('admin.guestPay.auto.next', 'Next try {at} UTC', {
                  at: when(row.original.nextAttemptAt),
                })}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'manual' && row.original.payoutStatus === 'requested' ? (
            <div className="flex justify-end">
              <Can code="GuestPayouts.SendNow">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={send.isPending}
                  onClick={() =>
                    send.mutate(row.original.payoutId, {
                      onSuccess: () =>
                        toast.success(t('admin.guestPay.auto.requeued', 'Queued for bKash')),
                    })
                  }
                >
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {t('admin.guestPay.auto.retry', 'Try again')}
                </Button>
              </Can>
            </div>
          ) : null,
      },
    ],
    [t, send],
  );

  const statusItems = [
    { value: ALL, label: t('admin.guestPay.all', 'All') },
    ...(['queued', 'sending', 'failed', 'manual', 'unknown', 'sent'] as const).map((s) => ({
      value: s,
      label: transferLabel(t, s),
    })),
  ];

  const field = (
    key: 'maxAuto' | 'maxAttempts' | 'retryMinutes',
    label: string,
    mode: 'decimal' | 'numeric',
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`ap-${key}`}>{label}</Label>
      <Input
        id={`ap-${key}`}
        inputMode={mode}
        value={v[key]}
        onChange={(e) => setV((p) => ({ ...p, [key]: e.target.value }))}
      />
      {errors[key] ? <p className="text-destructive text-xs">{te(errors[key])}</p> : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestPay.auto.title', 'Automatic bKash payouts')}
        subtitle={t(
          'admin.guestPay.auto.subtitle',
          'Send spot owners’ payout requests to their bKash number without anyone pressing a button.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Auto payout' },
        ]}
      />
      <GuestNav />

      <form onSubmit={submit} noValidate className="bg-card space-y-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-2">
          {settings.data?.configured ? (
            <Badge variant="outline" tone="success">
              {t('admin.guestPay.auto.configured', 'bKash payout account connected')}
            </Badge>
          ) : (
            <Badge variant="outline" tone="warning">
              {t(
                'admin.guestPay.auto.notConfigured',
                'No bKash payout account: add a “bkash_payout” gateway',
              )}
            </Badge>
          )}
          {settings.data?.mock ? (
            <Badge variant="outline" tone="info">
              {t('admin.guestPay.auto.mockOn', 'Test mode: transfers are simulated')}
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <span>
            <Label htmlFor="ap-auto">
              {t('admin.guestPay.auto.fieldAuto', 'Pay requests automatically')}
            </Label>
            <span className="text-muted-foreground block text-xs">
              {t(
                'admin.guestPay.auto.fieldAutoHint',
                'Only requests to a bKash number. Others stay on the Owner payouts page.',
              )}
            </span>
          </span>
          <Switch
            id="ap-auto"
            checked={v.autoPayout}
            onCheckedChange={(x) => setV((p) => ({ ...p, autoPayout: x === true }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {field(
            'maxAuto',
            t('admin.guestPay.auto.fieldMax', 'Largest automatic payout (BDT, empty = any)'),
            'decimal',
          )}
          {field(
            'maxAttempts',
            t('admin.guestPay.auto.fieldAttempts', 'Tries before a person takes over'),
            'numeric',
          )}
          {field(
            'retryMinutes',
            t('admin.guestPay.auto.fieldRetry', 'Minutes before the first retry'),
            'numeric',
          )}
        </div>
        <div className="flex justify-end">
          <Can code="GuestPayouts.Configure">
            <Button type="submit" disabled={save.isPending || settings.isLoading}>
              {t('common.save', 'Save')}
            </Button>
          </Can>
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-sm font-medium">{t('admin.guestPay.auto.transfers', 'Transfers')}</h2>
          <Select
            value={status || ALL}
            onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
            items={statusItems}
          >
            <SelectTrigger
              className="w-48"
              aria-label={t('admin.guestPay.auto.colStatus', 'Transfer')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {transfers.isError ? (
          <EmptyState
            variant="error"
            title={t('admin.guestPay.loadFailed', 'Could not load this page')}
            description={transfers.error?.message}
            actionLabel={t('common.retry', 'Retry')}
            onAction={() => transfers.refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            data={transfers.data ?? []}
            isLoading={transfers.isLoading}
            getRowId={(r) => String(r.id)}
            searchPlaceholder={t('admin.guestPay.auto.search', 'Search transfers...')}
            emptyTitle={t('admin.guestPay.auto.empty', 'No transfers yet')}
            emptyDescription={t(
              'admin.guestPay.auto.emptyDesc',
              'Turn on automatic payouts, or press “Send by bKash” on a request.',
            )}
          />
        )}
      </section>
    </div>
  );
}
