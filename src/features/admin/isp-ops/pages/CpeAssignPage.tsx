'use client';

import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import {
  Plus,
  Download,
  Router,
  CheckCircle2,
  UserCheck,
  MoreHorizontal,
  RotateCcw,
  User,
  MapPin,
  Search,
  X,
  Boxes,
} from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { Can } from '@/components/shared';
import { DataTable } from '@/features/shared/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import {
  INVENTORY_URL,
  idParam,
  mapCpeAssignment,
  type CpeAssignment,
  type CustomerOption,
} from '@/features/admin/inventory/api';
import {
  useAssignCpe,
  useCpeAssignments,
  useCustomerOptions,
  useReturnCpe,
} from '@/features/admin/inventory/hooks/use-cpe-assignments';
import { useInventoryItemOptions } from '@/features/admin/inventory/hooks/use-inventory-items';
import { useStoreLocationOptions } from '@/features/admin/inventory/hooks/use-store-locations';
import { useInventorySummary } from '@/features/admin/inventory/hooks/use-inventory-summary';
import { KpiTile } from '@/features/admin/inventory/shared/KpiTile';
import { ListState } from '@/features/admin/inventory/shared/ListState';
import { OptionSelect } from '@/features/admin/inventory/shared/OptionSelect';
import { FieldError, fieldError, fmtDateTime } from '@/features/admin/inventory/shared/form-utils';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { downloadCsv, fetchAllPages, todayYmd, useServerTable } from '@/features/admin/inventory/shared/table-utils';

import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';
import { cpeAssignSchema, cpeReturnSchema, type CpeAssignValues, type CpeReturnValues } from '../schemas/billing-ops.schema';
const MENU = 'inventory_purchess';

type Translate = ReturnType<typeof useLocale>['t'];

const statusOptions = (t: Translate) => [
  { value: 'assigned', label: t('admin.ops.cpeAssign.statusAssigned', 'Assigned') },
  { value: 'returned', label: t('admin.ops.cpeAssign.statusReturned', 'Returned') },
];

/** CPE / ONU assignment registry = GET /v1/inventory/cpe-assignments (issue from stock, return to stock). */
export function CpeAssignPage() {
  const { t } = useLocale();
  const table = useServerTable();
  const [status, setStatus] = useState<'' | 'assigned' | 'returned'>('');
  const query = useCpeAssignments({ page: table.page, pageSize: table.pageSize, search: table.search, status });
  const summary = useInventorySummary();
  const [assignOpen, setAssignOpen] = useState(false);
  const [returning, setReturning] = useState<CpeAssignment | null>(null);
  const [exporting, setExporting] = useState(false);

  const page = query.data;
  const s = summary.data;
  const issued = s ? s.cpeAssigned + s.cpeReturned : 0;

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const rows = (
        await fetchAllPages<unknown>(`${INVENTORY_URL}/cpe-assignments`, {
          status: status || undefined,
          search: table.search || undefined,
        })
      ).map(mapCpeAssignment);
      downloadCsv(
        `cpe_assignments_${todayYmd()}.csv`,
        ['Serial No', 'MAC Address', 'Item', 'Customer', 'Customer Mobile', 'Location', 'Assigned At', 'Status', 'Returned At', 'Assigned By', 'Note'],
        rows.map((r) => [
          r.serialNo,
          r.macAddress,
          r.itemName,
          r.customerName,
          r.customerMobile,
          r.locationName,
          r.assignedAt,
          r.status,
          r.returnedAt ?? '',
          r.assignedByName,
          r.note,
        ]),
      );
      toast.success(t('admin.ops.cpeAssign.exported', 'Exported {n} CPE records', { n: rows.length }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('admin.ops.cpeAssign.exportFailed', 'Export failed'));
    } finally {
      setExporting(false);
    }
  };

  const columns = useMemo<LegacyColumnDef<CpeAssignment, unknown>[]>(
    () => [
      {
        accessorKey: 'serialNo',
        header: t('admin.ops.cpeAssign.colSerial', 'CPE Serial Number'),
        enableHiding: false,
        size: 200,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <Router className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border/70">
                {row.original.serialNo}
              </span>
              {row.original.macAddress ? (
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">{row.original.macAddress}</p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'itemName',
        header: t('admin.ops.cpeAssign.colModel', 'Device Model'),
        size: 200,
        cell: ({ row }) => <span className="text-sm font-medium text-foreground">{row.original.itemName}</span>,
      },
      {
        accessorKey: 'customerName',
        header: t('admin.ops.cpeAssign.colSubscriber', 'Assigned Subscriber'),
        size: 200,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <span className="text-sm font-medium text-foreground">{row.original.customerName || '—'}</span>
              {row.original.customerMobile ? (
                <p className="font-mono text-xs text-muted-foreground">{row.original.customerMobile}</p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'locationName',
        header: t('admin.ops.cpeAssign.colLocation', 'Source Location'),
        size: 160,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate">{row.original.locationName || '—'}</span>
          </div>
        ),
      },
      {
        accessorKey: 'assignedAt',
        header: t('admin.ops.cpeAssign.colAssigned', 'Assigned'),
        size: 140,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{fmtDateTime(row.original.assignedAt)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.ops.cpeAssign.colStatus', 'Status'),
        size: 110,
        cell: ({ row }) =>
          row.original.status === 'assigned' ? (
            <Badge variant="outline" tone="success">
              {t('admin.ops.cpeAssign.statusAssigned', 'Assigned')}
            </Badge>
          ) : (
            <Badge variant="outline" tone="info">
              {t('admin.ops.cpeAssign.statusReturned', 'Returned')}
            </Badge>
          ),
      },
      {
        accessorKey: 'returnedAt',
        header: t('admin.ops.cpeAssign.colReturned', 'Returned'),
        size: 140,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{fmtDateTime(row.original.returnedAt)}</span>
        ),
      },
      {
        id: 'actions',
        header: '',
        size: 60,
        cell: ({ row }) => {
          const r = row.original;
          if (r.status !== 'assigned') return null;
          return (
            <Can menu={MENU} action="update">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t('admin.ops.cpeAssign.deviceActions', 'Device Actions')}
                  className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>{t('admin.ops.cpeAssign.deviceActions', 'Device Actions')}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => setReturning(r)}>
                    <RotateCcw className="h-3.5 w-3.5 mr-2" />
                    {t('admin.ops.cpeAssign.returnToStock', 'Return to Stock')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </Can>
          );
        },
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.ops.cpeAssign.title', 'CPE & Device Assignment')}
        subtitle={t('admin.ops.cpeAssign.subtitle', 'Issue ONUs / routers from stock to subscribers and take them back into stock.')}
        breadcrumb={[
          { label: t('common.crumb.dashboard', 'Dashboard'), href: '/admin/dashboard' },
          { label: t('common.crumb.inventory', 'Inventory'), href: '/admin/inventory/items' },
          { label: t('admin.ops.cpeAssign.crumb', 'CPE Assignment') },
        ]}
        actions={
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={exporting} className="h-9">
              <Download className="mr-2 h-4 w-4" />
              {exporting ? t('admin.ops.cpeAssign.exporting', 'Exporting…') : t('admin.ops.cpeAssign.exportRegistry', 'Export Registry')}
            </Button>
            <Can menu={MENU} action="create">
              <Button size="sm" onClick={() => setAssignOpen(true)} className="h-9">
                <Plus className="mr-2 h-4 w-4" />
                {t('admin.ops.cpeAssign.assign', 'Assign CPE')}
              </Button>
            </Can>
          </div>
        }
      />

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <KpiTile
          label={t('admin.ops.cpeAssign.kpiIssued', 'Total Issued')}
          icon={<Router className="h-4 w-4 text-primary" />}
          value={s ? formatCount(issued) : '—'}
          hint={t('admin.ops.cpeAssign.kpiIssuedHint', 'Assigned + returned')}
        />
        <KpiTile
          label={t('admin.ops.cpeAssign.kpiAssigned', 'Currently Assigned')}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
          value={s ? formatCount(s.cpeAssigned) : '—'}
          hint={t('admin.ops.cpeAssign.kpiAssignedHint', 'With subscribers')}
          hintClassName="text-emerald-600 dark:text-emerald-400 font-medium"
        />
        <KpiTile
          label={t('admin.ops.cpeAssign.statusReturned', 'Returned')}
          icon={<Boxes className="h-4 w-4 text-sky-500" />}
          value={s ? formatCount(s.cpeReturned) : '—'}
          hint={t('admin.ops.cpeAssign.kpiReturnedHint', 'Back in stock')}
          hintClassName="text-sky-600 dark:text-sky-400 font-medium"
        />
        <KpiTile
          label={t('admin.ops.cpeAssign.kpiRate', 'Deployment Rate')}
          icon={<UserCheck className="h-4 w-4 text-primary" />}
          value={s && issued > 0 ? `${Math.round((s.cpeAssigned / issued) * 100)}%` : '—'}
          hint={t('admin.ops.cpeAssign.kpiRateHint', 'Assigned ÷ issued')}
        />
      </div>

      <ListState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={!table.search && !status && page?.meta.total === 0}
        errorTitle={t('admin.ops.cpeAssign.loadFailed', 'Failed to load CPE records')}
        emptyTitle={t('admin.ops.cpeAssign.emptyTitle', 'No CPE assigned yet')}
        emptyDescription={t('admin.ops.cpeAssign.emptyDesc', 'Use Assign CPE to issue a device from stock to a subscriber.')}
        icon={<Router className="h-5 w-5" />}
      >
        <DataTable urlState
          columns={columns}
          data={page?.items ?? []}
          getRowId={(r) => r.id}
          searchPlaceholder={t('admin.ops.cpeAssign.searchPlaceholder', 'Search by serial, MAC, model or customer...')}
          emptyTitle={t('admin.ops.cpeAssign.emptyFiltered', 'No CPE records match your filters')}
          server={{
            page: table.page,
            pageSize: table.pageSize,
            total: page?.meta.total ?? 0,
            onPageChange: table.setPage,
            onPageSizeChange: table.onPageSizeChange,
            search: table.search,
            onSearchChange: table.onSearchChange,
          }}
          toolbarActions={
            <OptionSelect
              value={status}
              onChange={(v) => {
                setStatus(v === 'assigned' || v === 'returned' ? v : '');
                table.resetPage();
              }}
              options={statusOptions(t)}
              noneLabel={t('admin.ops.cpeAssign.allStatuses', 'All statuses')}
              className="h-9 min-w-36 w-auto text-xs"
            />
          }
        />
      </ListState>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-lg">
          {assignOpen ? <AssignForm onDone={() => setAssignOpen(false)} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={returning !== null} onOpenChange={(o) => !o && setReturning(null)}>
        <DialogContent className="sm:max-w-md">
          {returning ? <ReturnForm assignment={returning} onDone={() => setReturning(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CustomerPicker({
  value,
  onChange,
  invalid,
}: {
  value: CustomerOption | null;
  onChange: (c: CustomerOption | null) => void;
  invalid?: boolean;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 350);
  const options = useCustomerOptions(debounced, value === null);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
        <div className="min-w-0 text-sm">
          <span className="font-medium text-foreground">{value.name}</span>
          <span className="text-xs text-muted-foreground">
            {[value.mobile, value.pppoeId].filter(Boolean).map((v) => ` · ${v}`).join('')}
          </span>
        </div>
        <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0" aria-label={t('admin.ops.cpeAssign.clearCustomer', 'Clear customer')} onClick={() => onChange(null)}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  const results = options.data ?? [];
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="cpe-cust"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('admin.ops.cpeAssign.customerSearch', 'Search name, mobile or PPPoE ID…')}
          className="pl-8"
          aria-invalid={invalid || undefined}
          autoComplete="off"
        />
      </div>
      <div className="max-h-44 overflow-y-auto rounded-lg border border-border/60">
        {options.isLoading ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">{t('admin.ops.cpeAssign.searching', 'Searching…')}</p>
        ) : options.isError ? (
          <p className="px-3 py-2 text-xs text-destructive">{options.error.message}</p>
        ) : results.length === 0 ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">{t('admin.ops.cpeAssign.noCustomers', 'No customers found.')}</p>
        ) : (
          results.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(c)}
              className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-accent/60"
            >
              <span className="font-medium text-foreground">{c.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{[c.mobile, c.pppoeId].filter(Boolean).join(' · ')}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function AssignForm({ onDone }: { onDone: () => void }) {
  const { t, te } = useLocale();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CpeAssignValues>({
    resolver: zodResolver(cpeAssignSchema),
    defaultValues: { itemId: '', locationId: '', customer: null, serialNo: '', macAddress: '', note: '' },
  });

  const items = useInventoryItemOptions();
  const locations = useStoreLocationOptions();
  const assign = useAssignCpe();
  const err = assign.error;
  /** Client rule (translated) first, then the backend's validation message for the same field. */
  const errorFor = (field: keyof CpeAssignValues, apiKey: string) => {
    const message = errors[field]?.message;
    return typeof message === 'string' ? te(message) : fieldError(err, apiKey);
  };

  const itemOptions = useMemo(
    () => (items.data ?? []).map((i) => ({ value: i.id, label: [i.itemName, i.subcategory || i.category].filter(Boolean).join(' · ') })),
    [items.data],
  );
  const locationOptions = useMemo(
    () => (locations.data ?? []).map((l) => ({ value: l.id, label: l.locationName })),
    [locations.data],
  );

  const onSave = ({ itemId, locationId, customer, serialNo, macAddress, note }: CpeAssignValues) => {
    if (!customer) return;
    assign.mutate(
      {
        item_id: idParam(itemId),
        location_id: idParam(locationId),
        customer_id: idParam(customer.id),
        serial_no: serialNo.trim(),
        mac_address: macAddress.trim() || undefined,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(
            t('admin.ops.cpeAssign.assigned', 'CPE {serial} assigned to {name}', { serial: serialNo.trim(), name: customer.name }),
          );
          onDone();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Router className="h-5 w-5 text-primary" />
          {t('admin.ops.cpeAssign.assignTitle', 'Assign CPE Device')}
        </DialogTitle>
        <DialogDescription>
          {t('admin.ops.cpeAssign.assignDesc', "Issues one unit from the selected location's stock to the subscriber.")}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="cpe-item">{t('admin.ops.cpeAssign.fieldItem', 'Device Item *')}</Label>
            <Controller
              control={control}
              name="itemId"
              render={({ field }) => (
                <OptionSelect
                  id="cpe-item"
                  value={field.value}
                  onChange={field.onChange}
                  options={itemOptions}
                  placeholder={items.isLoading ? t('common.loading', 'Loading…') : t('admin.ops.cpeAssign.selectItem', 'Select item')}
                  disabled={items.isLoading}
                  invalid={Boolean(errorFor('itemId', 'item_id'))}
                />
              )}
            />
            <FieldError message={errorFor('itemId', 'item_id')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cpe-loc">{t('admin.ops.cpeAssign.fieldLocation', 'Source Location *')}</Label>
            <Controller
              control={control}
              name="locationId"
              render={({ field }) => (
                <OptionSelect
                  id="cpe-loc"
                  value={field.value}
                  onChange={field.onChange}
                  options={locationOptions}
                  placeholder={locations.isLoading ? t('common.loading', 'Loading…') : t('admin.ops.cpeAssign.selectLocation', 'Select location')}
                  disabled={locations.isLoading}
                  invalid={Boolean(errorFor('locationId', 'location_id'))}
                />
              )}
            />
            <FieldError message={errorFor('locationId', 'location_id') ?? fieldError(err, 'quantity')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cpe-cust">{t('admin.ops.cpeAssign.fieldCustomer', 'Customer *')}</Label>
          <Controller
            control={control}
            name="customer"
            render={({ field }) => <CustomerPicker value={field.value} onChange={field.onChange} invalid={Boolean(errorFor('customer', 'customer_id'))} />}
          />
          <FieldError message={errorFor('customer', 'customer_id')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="cpe-serial">{t('admin.ops.cpeAssign.fieldSerial', 'Serial Number (PON SN) *')}</Label>
            <Input
              id="cpe-serial"
              {...register('serialNo')}
              className="font-mono uppercase"
              aria-invalid={Boolean(errorFor('serialNo', 'serial_no')) || undefined}
            />
            <FieldError message={errorFor('serialNo', 'serial_no')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cpe-mac">{t('admin.ops.cpeAssign.fieldMac', 'MAC Address')}</Label>
            <Input id="cpe-mac" {...register('macAddress')} className="font-mono" aria-invalid={Boolean(errorFor('macAddress', 'mac_address')) || undefined} />
            <FieldError message={errorFor('macAddress', 'mac_address')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cpe-note">{t('admin.ops.cpeAssign.fieldNote', 'Note')}</Label>
          <Input id="cpe-note" {...register('note')} aria-invalid={Boolean(errorFor('note', 'note')) || undefined} />
          <FieldError message={errorFor('note', 'note')} />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={assign.isPending}>
          {assign.isPending ? t('admin.ops.cpeAssign.assigning', 'Assigning…') : t('admin.ops.cpeAssign.assign', 'Assign CPE')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ReturnForm({ assignment, onDone }: { assignment: CpeAssignment; onDone: () => void }) {
  const { t, te } = useLocale();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CpeReturnValues>({ resolver: zodResolver(cpeReturnSchema), defaultValues: { locationId: assignment.locationId, note: '' } });
  const locations = useStoreLocationOptions();
  const returnCpe = useReturnCpe();
  const locationOptions = useMemo(
    () => (locations.data ?? []).map((l) => ({ value: l.id, label: l.locationName })),
    [locations.data],
  );

  const onSave = ({ locationId, note }: CpeReturnValues) => {
    returnCpe.mutate(
      {
        id: assignment.id,
        body: {
          location_id: locationId && locationId !== assignment.locationId ? idParam(locationId) : undefined,
          note: note.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success(t('admin.ops.cpeAssign.returned', 'CPE {serial} returned to stock', { serial: assignment.serialNo }));
          onDone();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <RotateCcw className="h-5 w-5 text-primary" />
          {t('admin.ops.cpeAssign.returnTitle', 'Return CPE to Stock?')}
        </DialogTitle>
        <DialogDescription>
          {t('admin.ops.cpeAssign.returnDesc', '{item} · SN {serial} from {customer} goes back into stock (+1).', {
            item: assignment.itemName,
            serial: assignment.serialNo,
            customer: assignment.customerName || t('admin.ops.cpeAssign.customerFallback', 'customer'),
          })}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 py-4">
        <div className="space-y-1.5">
          <Label htmlFor="ret-loc">{t('admin.ops.cpeAssign.returnLocation', 'Return to Location')}</Label>
          <Controller
            control={control}
            name="locationId"
            render={({ field }) => (
              <OptionSelect
                id="ret-loc"
                value={field.value}
                onChange={(v) => field.onChange(v || assignment.locationId)}
                options={locationOptions}
                placeholder={assignment.locationName || t('admin.ops.cpeAssign.originalLocation', 'Original location')}
                disabled={locations.isLoading}
              />
            )}
          />
          <FieldError message={fieldError(returnCpe.error, 'location_id')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ret-note">{t('admin.ops.cpeAssign.fieldNote', 'Note')}</Label>
          <Input id="ret-note" {...register('note')} aria-invalid={Boolean(errors.note) || undefined} />
          {typeof errors.note?.message === 'string' && <p className="text-xs text-destructive">{te(errors.note.message)}</p>}
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={returnCpe.isPending}>
          {returnCpe.isPending ? t('admin.ops.cpeAssign.returning', 'Returning…') : t('admin.ops.cpeAssign.returnToStock', 'Return to Stock')}
        </Button>
      </DialogFooter>
    </form>
  );
}
