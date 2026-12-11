'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import {
  FileBadge,
  Plus,
  Clock,
  X,
  Eye,
  Users,
  Pencil,
  Trash2,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatBdtWithSymbol, formatCount } from '@/lib/format';
import { useLocale, useTranslations } from '@/i18n/locale-context';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { BillingCustomerPicker } from '../components/BillingCustomerPicker';
import {
  fmtDay,
  fmtStamp,
  useCreditBalances,
  useCreditMutations,
  useCreditNotes,
  useCreditSummary,
  type CreditBalance,
  type CreditNote,
} from '../hooks/use-billing-config';
import { creditNoteEditSchema, issueCreditSchema, type CreditNoteEditValues, type IssueCreditValues } from '../schemas/billing-ops.schema';
import { Can } from '@/lib/permissions';

type View = 'notes' | 'balances';

export function CreditsPage() {
  const t = useTranslations();
  const [view, setView] = useState<View>('notes');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [customerFilter, setCustomerFilter] = useState<{ id: number; name: string } | null>(null);

  const summary = useCreditSummary();
  const notes = useCreditNotes({ page, perPage, search, customerId: customerFilter?.id ?? null }, view === 'notes');
  const balances = useCreditBalances({ page, perPage, search }, view === 'balances');
  const active = view === 'notes' ? notes : balances;

  const [selected, setSelected] = useState<CreditNote | null>(null);
  const [isIssueOpen, setIsIssueOpen] = useState(false);

  if (summary.isLoading) return <PageSkeleton variant="cards" rows={6} />;
  if (summary.isError) {
    return (
      <EmptyState variant="error"
        title={t('admin.ops.credits.loadFailed', 'Failed to load credit notes')}
        description={errorMessage(summary.error, t('admin.ops.credits.loadFailedHint', 'Could not load the credit note ledger.'))}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => summary.refetch()}
      />
    );
  }

  const s = summary.data;
  const total = active.data?.meta.total ?? 0;
  const switchView = (v: View) => {
    setView(v);
    setPage(1);
  };

  const noteColumns: LegacyColumnDef<CreditNote, unknown>[] = [
    {
      id: 'note',
      header: t('admin.ops.credits.colNote', 'Note # & Date'),
      enableSorting: false,
      cell: ({ row: { original: credit } }) => (
        <div>
          <button
            type="button"
            onClick={() => setSelected(credit)}
            className="font-mono text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
          >
            #{credit.id}
          </button>
          <div className="text-xs text-muted-foreground font-mono mt-0.5">{fmtDay(credit.createdAt)}</div>
        </div>
      ),
    },
    {
      id: 'customer',
      header: t('admin.ops.credits.colCustomer', 'Customer'),
      enableSorting: false,
      meta: { mobile: 'title' },
      cell: ({ row: { original: credit } }) => (
        <div>
          <div className="font-medium text-foreground text-xs">{credit.customerName ?? t('admin.ops.credits.customerN', 'Customer #{id}', { id: credit.customerId })}</div>
          {credit.customerMobile && <div className="text-xs text-muted-foreground font-mono">{credit.customerMobile}</div>}
        </div>
      ),
    },
    {
      id: 'amount',
      header: t('admin.ops.credits.colAmount', 'Amount'),
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono font-bold text-emerald-500 text-sm">{formatBdtWithSymbol(row.original.amount)}</span>,
    },
    {
      id: 'reason',
      header: t('admin.ops.credits.colReason', 'Reason'),
      enableSorting: false,
      cell: ({ row: { original: credit } }) => (
        <div className="text-xs text-foreground font-medium line-clamp-2 md:truncate md:max-w-[260px]" title={credit.reason}>
          {credit.reason}
        </div>
      ),
    },
    {
      id: 'issuedBy',
      header: t('admin.ops.credits.colIssuedBy', 'Issued By'),
      enableSorting: false,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.createdByName ?? '—'}</span>,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">{t('common.actions', 'Actions')}</div>,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row: { original: credit } }) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            aria-label={t('admin.ops.credits.viewNote', 'View credit note')}
            onClick={() => setSelected(credit)}
            className="h-7 w-7 p-0 hover:bg-primary/10 hover:text-primary"
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const balanceColumns: LegacyColumnDef<CreditBalance, unknown>[] = [
    {
      id: 'customer',
      header: t('admin.ops.credits.colCustomer', 'Customer'),
      enableSorting: false,
      meta: { mobile: 'title' },
      cell: ({ row: { original: b } }) => (
        <div>
          <div className="font-medium text-foreground text-xs">{b.customerName ?? t('admin.ops.credits.customerN', 'Customer #{id}', { id: b.customerId })}</div>
          {b.customerMobile && <div className="text-xs text-muted-foreground font-mono">{b.customerMobile}</div>}
        </div>
      ),
    },
    {
      id: 'balance',
      header: t('admin.ops.credits.colBalance', 'Credit Balance'),
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono font-bold text-emerald-500 text-sm">{formatBdtWithSymbol(row.original.balance)}</span>,
    },
    {
      id: 'notes',
      header: t('admin.ops.credits.colNotes', 'Notes'),
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono">{formatCount(row.original.notesCount)}</span>,
    },
    {
      id: 'lastCredit',
      header: t('admin.ops.credits.colLastCredit', 'Last Credit'),
      enableSorting: false,
      cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{fmtDay(row.original.lastCreditAt)}</span>,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">{t('common.actions', 'Actions')}</div>,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row: { original: b } }) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs text-primary hover:bg-primary/10"
            onClick={() => {
              setCustomerFilter({ id: b.customerId, name: b.customerName ?? `#${b.customerId}` });
              setSearch('');
              switchView('notes');
            }}
          >
            {t('admin.ops.credits.viewNotes', 'View notes')}
          </Button>
        </div>
      ),
    },
  ];

  const server = {
    page,
    pageSize: perPage,
    total,
    onPageChange: setPage,
    onPageSizeChange: (n: number) => {
      setPerPage(n);
      setPage(1);
    },
    search,
    onSearchChange: (value: string) => {
      setSearch(value);
      setPage(1);
    },
  };

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title={t('admin.ops.credits.title', 'Credit Notes')}
        subtitle={t('admin.ops.credits.subtitle', "Goodwill, outage and billing-correction credits owed to customers, and each customer's credit balance.")}
        breadcrumb={[
          { label: t('admin.customers.list.breadcrumbAdmin', 'Admin'), url: '/admin/dashboard' },
          { label: t('common.crumb.collections', 'Collections') },
          { label: t('admin.ops.credits.crumb', 'Credit Notes') },
        ]}
        actions={
          <Can code="CreditNotes.Create">
            <Button
              size="sm"
              onClick={() => setIsIssueOpen(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs shadow-sm gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> {t('admin.ops.credits.issue', 'Issue Credit Note')}
            </Button>
          </Can>
        }
      />

      {/* KPI ribbon (SQL totals) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Kpi
          label={t('admin.ops.credits.kpiTotal', 'Total Credits Issued')}
          value={formatBdtWithSymbol(s?.totalAmount ?? 0)}
          hint={t('admin.ops.credits.kpiTotalHint', 'All credit notes on record')}
          icon={<FileBadge className="h-4 w-4" />}
          tone="bg-primary/10 text-primary"
        />
        <Kpi
          label={t('admin.ops.credits.kpiMonth', 'This Month')}
          value={formatBdtWithSymbol(s?.monthAmount ?? 0)}
          hint={t('admin.ops.credits.kpiMonthHint', '{count} notes since {date}', { count: formatCount(s?.monthCount ?? 0), date: fmtDay(s?.monthStart) })}
          icon={<Clock className="h-4 w-4" />}
          tone="bg-amber-500/10 text-amber-500"
        />
        <Kpi
          label={t('admin.ops.credits.kpiCustomers', 'Customers With Credit')}
          value={formatCount(s?.customersCount ?? 0)}
          hint={t('admin.ops.credits.kpiCustomersHint', 'Distinct customers')}
          icon={<Users className="h-4 w-4" />}
          tone="bg-emerald-500/10 text-emerald-500"
        />
        <Kpi
          label={t('admin.ops.credits.kpiNotes', 'Credit Notes')}
          value={formatCount(s?.notesCount ?? 0)}
          hint={t('admin.ops.credits.kpiNotesHint', 'Notes issued')}
          icon={<Wallet className="h-4 w-4" />}
          tone="bg-purple-500/10 text-purple-500"
        />
      </div>

      {/* View switch */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/40 border border-border/60">
          {(
            [
              { key: 'notes', label: t('admin.ops.credits.tabNotes', 'Credit Notes') },
              { key: 'balances', label: t('admin.ops.credits.tabBalances', 'Customer Balances') },
            ] as const
          ).map((pill) => (
            <Button
              key={pill.key}
              type="button"
              size="sm"
              variant={view === pill.key ? 'default' : 'ghost'}
              onClick={() => switchView(pill.key)}
              className={cn(
                'text-xs h-7 px-2.5 font-medium transition',
                view === pill.key ? 'bg-primary text-primary-foreground font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {pill.label}
            </Button>
          ))}
        </div>
        {customerFilter && view === 'notes' && (
          <Badge variant="outline" className="gap-1 text-xs">
            {customerFilter.name}
            <button type="button" aria-label={t('admin.ops.credits.clearFilter', 'Clear customer filter')} onClick={() => setCustomerFilter(null)}>
              <X className="h-3 w-3" />
            </button>
          </Badge>
        )}
      </div>

      {/* Main table */}
      {active.isError ? (
        <EmptyState variant="error"
          title={t('admin.ops.credits.listFailed', 'Failed to load')}
          description={errorMessage(active.error)}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => active.refetch()}
        />
      ) : !active.isLoading && total === 0 && !search && !customerFilter ? (
        <EmptyState
          title={view === 'notes' ? t('admin.ops.credits.emptyNotes', 'No credit notes found') : t('admin.ops.credits.emptyBalances', 'No customer has a credit balance')}
          description={t('admin.ops.credits.emptyHint', 'Issue a credit note to get started.')}
          actionLabel={t('admin.ops.credits.issue', 'Issue Credit Note')}
          onAction={() => setIsIssueOpen(true)}
        />
      ) : view === 'notes' ? (
        <DataTable
          key="notes"
          className={cn(notes.isFetching && 'opacity-80')}
          columns={noteColumns}
          data={notes.data?.items ?? []}
          isLoading={notes.isLoading && !notes.data}
          getRowId={(credit) => String(credit.id)}
          enableColumnVisibility={false}
          searchPlaceholder={t('admin.ops.credits.searchNotes', 'Search by customer, mobile, reason or note #…')}
          emptyTitle={t('admin.ops.credits.emptyNotes', 'No credit notes found')}
          emptyDescription={t('admin.ops.credits.noMatch', 'No records match your search.')}
          server={server}
        />
      ) : (
        <DataTable
          key="balances"
          className={cn(balances.isFetching && 'opacity-80')}
          columns={balanceColumns}
          data={balances.data?.items ?? []}
          isLoading={balances.isLoading && !balances.data}
          getRowId={(b) => String(b.customerId)}
          enableColumnVisibility={false}
          searchPlaceholder={t('admin.ops.credits.searchBalances', 'Search customer name or mobile…')}
          emptyTitle={t('admin.ops.credits.emptyBalances', 'No customer has a credit balance')}
          emptyDescription={t('admin.ops.credits.noMatch', 'No records match your search.')}
          server={server}
        />
      )}

      <CreditSheet credit={selected} onClose={() => setSelected(null)} />

      <Dialog open={isIssueOpen} onOpenChange={setIsIssueOpen}>
        <DialogContent className="sm:max-w-md p-6 border-border/80 shadow-xl">
          {isIssueOpen && <IssueCreditForm onDone={() => setIsIssueOpen(false)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Kpi({ label, value, hint, icon, tone }: { label: string; value: string; hint: string; icon: React.ReactNode; tone: string }) {
  return (
    <Card className="border border-border/70 bg-card/60 backdrop-blur-md shadow-sm relative overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
          <div className={cn('p-2 rounded-lg', tone)}>{icon}</div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-black tracking-tight text-foreground font-mono">{value}</span>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">{hint}</div>
      </CardContent>
    </Card>
  );
}

function CreditSheet({ credit, onClose }: { credit: CreditNote | null; onClose: () => void }) {
  const { t, te } = useLocale();
  const { update, remove } = useCreditMutations();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreditNoteEditValues>({ resolver: zodResolver(creditNoteEditSchema), defaultValues: { amount: '', reason: '' } });
  const errorOf = (key: keyof CreditNoteEditValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? <p className="text-xs text-destructive">{te(message)}</p> : null;
  };

  const close = () => {
    setEditing(false);
    setConfirmDelete(false);
    onClose();
  };

  const save = ({ amount, reason }: CreditNoteEditValues) => {
    if (!credit) return;
    update.mutate(
      { id: credit.id, amount: Number(amount), reason },
      {
        onSuccess: () => {
          toast.success(t('admin.ops.credits.updated', 'Credit note #{id} updated', { id: credit.id }));
          close();
        },
      },
    );
  };

  return (
    <Sheet open={credit !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto border-l border-border/80 p-6 space-y-6">
        {credit && (
          <>
            <SheetHeader className="space-y-1">
              <Badge variant="outline" className="w-fit text-xs font-semibold tracking-wider bg-primary/10 text-primary border-primary/20">
                {t('admin.ops.credits.sheetBadge', 'Credit Note')}
              </Badge>
              <SheetTitle className="text-xl font-bold text-foreground font-mono">#{credit.id}</SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                {credit.createdByName
                  ? t('admin.ops.credits.issuedAtBy', 'Issued {when} by {name}', { when: fmtStamp(credit.createdAt), name: credit.createdByName })
                  : t('admin.ops.credits.issuedAt', 'Issued {when}', { when: fmtStamp(credit.createdAt) })}
              </SheetDescription>
            </SheetHeader>

            <div className="p-4 rounded-xl bg-muted/30 border border-border/60">
              <div className="text-xs text-muted-foreground font-semibold">{t('admin.ops.credits.creditAmount', 'Credit Amount')}</div>
              <div className="text-2xl font-black font-mono text-emerald-500 mt-0.5">{formatBdtWithSymbol(credit.amount)}</div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border/50">
                <span className="text-muted-foreground">{t('admin.ops.credits.colCustomer', 'Customer')}</span>
                <span className="font-semibold text-foreground">{credit.customerName ?? `#${credit.customerId}`}</span>
              </div>
              {credit.customerMobile && (
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border/50">
                  <span className="text-muted-foreground">{t('admin.ops.credits.mobile', 'Mobile')}</span>
                  <span className="font-mono text-foreground">{credit.customerMobile}</span>
                </div>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleSubmit(save)} noValidate className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  <label htmlFor="cn-edit-amount" className="font-semibold">{t('admin.ops.credits.amountTaka', 'Amount (৳)')}</label>
                  <Input
                    id="cn-edit-amount"
                    type="number"
                    min={0.01}
                    step="0.01"
                    {...register('amount')}
                    aria-invalid={Boolean(errors.amount) || undefined}
                    className="h-9 text-xs font-mono"
                  />
                  {errorOf('amount')}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cn-edit-reason" className="font-semibold">{t('admin.ops.credits.colReason', 'Reason')}</label>
                  <Textarea
                    id="cn-edit-reason"
                    maxLength={255}
                    {...register('reason')}
                    aria-invalid={Boolean(errors.reason) || undefined}
                    className="text-xs min-h-16"
                  />
                  {errorOf('reason')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" className="text-xs h-9" onClick={() => setEditing(false)}>
                    {t('common.cancel', 'Cancel')}
                  </Button>
                  <Button type="submit" disabled={update.isPending} className="text-xs h-9 bg-primary text-primary-foreground">
                    {update.isPending ? t('admin.ops.credits.saving', 'Saving…') : t('common.save', 'Save')}
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <div className="p-3 rounded-xl bg-card border border-border/50 space-y-1 text-xs">
                  <span className="text-xs font-semibold text-muted-foreground">{t('admin.ops.credits.colReason', 'Reason')}</span>
                  <p className="text-foreground font-medium leading-relaxed">{credit.reason}</p>
                </div>
                <div className="space-y-2 pt-4 border-t border-border/60">
                  <div className="grid grid-cols-2 gap-2">
                    <Can code="CreditNotes.Create">
                      <Button
                        variant="outline"
                        className="text-xs h-9 gap-1.5"
                        onClick={() => {
                          reset({ amount: String(credit.amount), reason: credit.reason });
                          setEditing(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" /> {t('common.edit', 'Edit')}
                      </Button>
                    </Can>
                    <Can code="CreditNotes.Create">
                      <Button variant="outline" className="text-xs h-9 gap-1.5 text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                        <Trash2 className="h-3.5 w-3.5" /> {t('common.delete', 'Delete')}
                      </Button>
                    </Can>
                  </div>
                  <Button variant="outline" onClick={close} className="w-full text-xs h-9">
                    {t('common.close', 'Close')}
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </SheetContent>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('admin.ops.credits.deleteTitle', 'Delete this credit note?')}
        description={t('admin.ops.credits.deleteDesc', "The customer's credit balance goes down by this amount.")}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!credit) return;
          remove.mutate(credit.id, {
            onSuccess: () => {
              toast.success(t('admin.ops.credits.deleted', 'Credit note #{id} deleted', { id: credit.id }));
              close();
            },
          });
        }}
      />
    </Sheet>
  );
}

function IssueCreditForm({ onDone }: { onDone: () => void }) {
  const { t, te } = useLocale();
  const { create } = useCreditMutations();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<IssueCreditValues>({ resolver: zodResolver(issueCreditSchema), defaultValues: { customer: null, amount: '', reason: '' } });
  const errorOf = (key: keyof IssueCreditValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? <p className="text-xs text-destructive">{te(message)}</p> : null;
  };

  const submit = ({ customer, amount, reason }: IssueCreditValues) => {
    if (!customer) return;
    create.mutate(
      { customerId: customer.id, amount: Number(amount), reason },
      {
        onSuccess: (note) => {
          toast.success(t('admin.ops.credits.issued', 'Credit note #{id} issued to {name}', { id: note.id, name: customer.name }));
          onDone();
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-base font-bold flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Plus className="h-4 w-4" />
          </div>
          {t('admin.ops.credits.issue', 'Issue Credit Note')}
        </DialogTitle>
        <DialogDescription className="text-xs">{t('admin.ops.credits.issueDesc', 'Record a credit owed to a customer (goodwill, outage, billing correction).')}</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4 pt-2">
        <div className="space-y-1.5">
          <label htmlFor="cn-customer" className="text-xs font-semibold">{t('admin.ops.credits.colCustomer', 'Customer')} *</label>
          <Controller control={control} name="customer" render={({ field }) => <BillingCustomerPicker id="cn-customer" value={field.value} onChange={field.onChange} />} />
          {errorOf('customer')}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cn-amount" className="text-xs font-semibold">{t('admin.ops.credits.amountTaka', 'Amount (৳)')} *</label>
          <Input
            id="cn-amount"
            type="number"
            min={0.01}
            step="0.01"
            {...register('amount')}
            aria-invalid={Boolean(errors.amount) || undefined}
            className="text-xs h-9 font-mono"
          />
          {errorOf('amount')}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cn-reason" className="text-xs font-semibold">{t('admin.ops.credits.colReason', 'Reason')} *</label>
          <Textarea
            id="cn-reason"
            maxLength={255}
            {...register('reason')}
            aria-invalid={Boolean(errors.reason) || undefined}
            className="text-xs min-h-16"
            placeholder={t('admin.ops.credits.reasonPlaceholder', 'Why the customer is credited')}
          />
          {errorOf('reason')}
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={create.isPending}
            className="w-full text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground h-9 shadow-xs"
          >
            {create.isPending ? t('admin.ops.credits.issuing', 'Issuing…') : t('admin.ops.credits.issue', 'Issue Credit Note')}
          </Button>
        </div>
      </form>
    </>
  );
}
