'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { useGuestPlans } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { taka } from '@/features/admin/guest-wifi/types';
import { PriceRuleDialog } from '../components/PriceRuleDialog';
import { useDayLabels } from '../components/dayLabels';
import { useDeleteRule, usePriceRules, usePricesNow } from '../hooks/useGuestPayments';
import { ALL_DAYS_MASK, daysFromMask, hhmm, isAllDay, ruleValueLabel } from '../lib';
import type { PriceRule } from '../types';

/** Time-of-day and weekday prices for guest passes. */
export function GuestPricingPage() {
  const { t } = useLocale();
  const dayLabel = useDayLabels();
  const rules = usePriceRules();
  const plans = useGuestPlans();
  const now = usePricesNow();
  const remove = useDeleteRule();
  const [editing, setEditing] = useState<PriceRule | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<PriceRule | null>(null);

  const planName = useMemo(() => {
    const m = new Map((plans.data ?? []).map((p) => [p.id, p.name]));
    return (id: number | null) => (id == null ? null : (m.get(id) ?? `#${id}`));
  }, [plans.data]);

  const columns = useMemo<LegacyColumnDef<PriceRule, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('admin.guestPay.rules.colName', 'Rule'),
        enableHiding: false,
        cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'planId',
        header: t('admin.guestPay.rules.colPlan', 'Plan'),
        cell: ({ row }) => (
          <span className="text-xs">
            {planName(row.original.planId) ?? t('admin.guestPay.rules.allPlans', 'Every plan')}
          </span>
        ),
      },
      {
        id: 'when',
        header: t('admin.guestPay.rules.colWhen', 'When'),
        cell: ({ row }) => {
          const r = row.original;
          const days =
            r.weekdays === ALL_DAYS_MASK
              ? t('admin.guestPay.rules.everyDay', 'Every day')
              : daysFromMask(r.weekdays).map(dayLabel).join(', ');
          const time = isAllDay(r)
            ? t('admin.guestPay.rules.allDay', 'all day')
            : `${hhmm(r.startTime)}–${hhmm(r.endTime)}`;
          return (
            <span className="text-xs">
              {days} · {time}
            </span>
          );
        },
      },
      {
        id: 'value',
        header: t('admin.guestPay.rules.colPrice', 'Price'),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{ruleValueLabel(row.original)}</span>
        ),
      },
      {
        accessorKey: 'priority',
        header: t('admin.guestPay.rules.colPriority', 'Priority'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.priority}</span>,
      },
      {
        accessorKey: 'active',
        header: t('admin.guestPay.rules.colActive', 'Status'),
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
            <Can code="GuestWifi.Configure">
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
    [t, planName, dayLabel],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestPay.rules.title', 'Busy-hour pricing')}
        subtitle={t(
          'admin.guestPay.rules.subtitle',
          'Charge more at busy hours or less at quiet ones. Guests see and pay the price of the moment.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Pricing' },
        ]}
        actions={
          <Can code="GuestWifi.Configure">
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.guestPay.rules.add', 'Add rule')}
            </Button>
          </Can>
        }
      />
      <GuestNav />

      {(now.data ?? []).length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-sm font-medium">
            {t('admin.guestPay.rules.nowTitle', 'Prices right now')}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(now.data ?? []).map((p) => (
              <div key={p.planId} className="bg-card rounded-xl border p-3">
                <p className="text-muted-foreground truncate text-xs">{planName(p.planId)}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-semibold tabular-nums">
                    {taka(p.priceCents)}
                  </span>
                  {p.priceCents !== p.basePriceCents ? (
                    <span className="text-muted-foreground font-mono text-xs line-through">
                      {taka(p.basePriceCents)}
                    </span>
                  ) : null}
                </p>
                <p className="text-muted-foreground text-xs">
                  {p.ruleName ?? t('admin.guestPay.rules.normalPrice', 'Normal price')}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {rules.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestPay.loadFailed', 'Could not load this page')}
          description={rules.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => rules.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rules.data ?? []}
          isLoading={rules.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestPay.rules.search', 'Search rules...')}
          emptyTitle={t('admin.guestPay.rules.empty', 'No price rules')}
          emptyDescription={t(
            'admin.guestPay.rules.emptyDesc',
            'Every plan sells at its normal price. Add a rule, for example ×1.5 from 18:00 to 23:00.',
          )}
        />
      )}

      <PriceRuleDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        rule={editing}
        plans={plans.data ?? []}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.guestPay.rules.deleteTitle', 'Delete this rule?')}
        description={t(
          'admin.guestPay.rules.deleteDesc',
          'Plans go back to their normal price at these hours.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => toast.success(t('admin.guestPay.rules.deleted', 'Rule deleted')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
