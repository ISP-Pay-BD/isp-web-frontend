'use client';

import Link from 'next/link';
import { Plus, FileSpreadsheet, Trash2, MoreHorizontal, Phone, Download, Receipt, Server, Package as PackageIcon, Send, ToggleLeft, Key, ArrowRightLeft } from 'lucide-react';

import type { useExportCustomers } from '../../hooks/use-customers';
import type { CustomerListFilters } from '../../types';
import { Can } from '@/components/shared/Can';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslations } from '@/i18n/locale-context';
import type { BulkModal, CustomerActions } from './list-helpers';

/** L3-6: flip on once ImportCustomersPage drives the preview → commit flow. */
const IMPORT_ENABLED = false;

interface CustomerListHeaderActionsProps {
  listFilters: CustomerListFilters;
  exportMutation: ReturnType<typeof useExportCustomers>;
  actions: CustomerActions;
  selectedCount: number;
  openBulk: (modal: Exclude<BulkModal, null>) => void;
}

/** Page-header toolbar: export, PPPoE sync, bulk operations menu, import and new customer. */
export function CustomerListHeaderActions({ listFilters, exportMutation, actions, selectedCount, openBulk }: CustomerListHeaderActionsProps) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Export (server-side xlsx with the active filters) */}
      <Button
        variant="outline"
        size="sm"
        disabled={exportMutation.isPending}
        onClick={() => exportMutation.mutate(listFilters)}
        className="text-xs h-9 border-border/80 hover:bg-accent"
      >
        <Download className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
        {exportMutation.isPending ? t('admin.customers.list.exporting', 'Exporting…') : t('admin.customers.list.export', 'Export')}
      </Button>

      {/* Sync PPPoE ids with the routers (whole tenant) */}
      <Can menu="customer" action="update">
        <Button
          variant="outline"
          size="sm"
          disabled={actions.syncPppoe.isPending}
          onClick={() => actions.syncPppoe.mutate(undefined)}
          className="text-xs h-9 border-border/80 hover:bg-accent"
          title={t('admin.customers.list.syncHint', "Re-link every customer's PPPoE secret id from its router")}
        >
          <Key className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
          {actions.syncPppoe.isPending ? t('admin.customers.list.syncing', 'Syncing…') : t('admin.customers.list.sync', 'Sync PPPoE')}
        </Button>
      </Can>

      {/* More Operations Menu (Classic ISP Actions) */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm" aria-label={t('admin.customers.list.bulkOps', 'Bulk operations')} className="text-xs h-9 border-border/80 hover:bg-accent">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-56 p-1">
          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {t('admin.customers.list.bulkTitle', 'Bulk Operations ({n} Selected)', { n: selectedCount })}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('sms')}>
            <Send className="h-3.5 w-3.5 text-blue-500" /> {t('admin.customers.list.sendSms', 'Send SMS')}
          </DropdownMenuItem>
          <Can menu="sms_message" action="create">
            <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('voice')}>
              <Phone className="h-3.5 w-3.5 text-violet-500" /> {t('admin.customers.list.voiceSms', 'Voice SMS')}
            </DropdownMenuItem>
          </Can>
          <Can menu="customer" action="delete">
            <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('transfer')}>
              <ArrowRightLeft className="h-3.5 w-3.5 text-sky-500" /> {t('admin.customers.list.bulkTransfer', 'Transfer to POP / Admin')}
            </DropdownMenuItem>
          </Can>
          <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('router')}>
            <Server className="h-3.5 w-3.5 text-primary" /> {t('admin.customers.list.bulkRouter', 'Migrate / Change Router')}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('package')}>
            <PackageIcon className="h-3.5 w-3.5 text-amber-500" /> {t('admin.customers.list.bulkPackage', 'Change Package')}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('accStatus')}>
            <ToggleLeft className="h-3.5 w-3.5 text-emerald-500" /> {t('admin.customers.list.bulkAccStatus', 'Set Account Status')}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('recharge')}>
            <Receipt className="h-3.5 w-3.5 text-purple-500" /> {t('admin.customers.list.bulkRecharge', 'Bulk Recharge')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" className="gap-2 cursor-pointer text-xs" onClick={() => openBulk('delete')}>
            <Trash2 className="h-3.5 w-3.5" /> {t('admin.customers.list.bulkDelete', 'Delete Selected ({n})', { n: selectedCount })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Import & New Customer buttons */}
      <Can menu="customer" action="create">
        {/* L3-6: hidden until the page uses the two-step import
            (POST /v1/customers/import/preview → mapping → commit); the
            one-shot `import-excel` route it calls does not exist on the API. */}
        {IMPORT_ENABLED && (
          <Button variant="outline" size="sm" className="text-xs h-9 border-border/80 hover:bg-accent" render={<Link href="/admin/customers/import" />}>
            <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> {t('admin.customers.list.importExcel', 'Import Excel')}
          </Button>
        )}
        <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 shadow-sm" render={<Link href="/admin/customers/new" />}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> {t('admin.customers.list.newCustomer', 'New Customer')}
        </Button>
      </Can>
    </div>
  );
}
