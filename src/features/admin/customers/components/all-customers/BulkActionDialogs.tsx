'use client';

import { Trash2, Receipt, Server, Package as PackageIcon, ToggleLeft } from 'lucide-react';

import type { PackageOption, SelectOption } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useTranslations } from '@/i18n/locale-context';
import { labels, type CustomerActions } from './list-helpers';

/** Props every bulk dialog shares: visibility, the selected ids and the "done" callback. */
interface BulkDialogBaseProps {
  open: boolean;
  onClose: () => void;
  selected: string[];
  count: number;
  onDone: () => void;
}

interface BulkRouterDialogProps extends BulkDialogBaseProps {
  routerOptions: SelectOption[];
  loading: boolean;
  value: string;
  onValueChange: (value: string) => void;
  mutation: CustomerActions['bulkUpdateRouter'];
}

/** Bulk migrate router dialog. */
export function BulkRouterDialog({
  open,
  onClose,
  selected,
  count,
  onDone,
  routerOptions,
  loading,
  value,
  onValueChange,
  mutation,
}: BulkRouterDialogProps) {
  const t = useTranslations();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Server className="text-primary h-5 w-5" />
            {t('admin.customers.list.routerTitle', 'Change Router')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.customers.list.routerHint',
              'Reassign {n} subscribers to another MikroTik router.',
              { n: count },
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="targetRouter" className="text-xs font-semibold">
              {t('admin.customers.list.targetRouter', 'Target Router')}
            </Label>
            <Select
              value={value || null}
              onValueChange={(val) => onValueChange(val || '')}
              items={labels(routerOptions)}
            >
              <SelectTrigger id="targetRouter" className="h-10 text-xs">
                <SelectValue
                  placeholder={
                    loading
                      ? t('admin.customers.list.loadingRouters', 'Loading routers…')
                      : t('admin.customers.list.selectRouter', 'Select router')
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {routerOptions.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onClose()}>
            {t('admin.customers.list.cancel', 'Cancel')}
          </Button>
          <Button
            size="sm"
            disabled={!value || mutation.isPending}
            onClick={() =>
              mutation.mutate({ ids: selected, routerId: value }, { onSuccess: onDone })
            }
            className="gap-1"
          >
            <Server className="h-3.5 w-3.5" />{' '}
            {t('admin.customers.list.reassignRouter', 'Reassign Router')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BulkPackageDialogProps extends BulkDialogBaseProps {
  packageOptions: PackageOption[];
  loading: boolean;
  value: string;
  onValueChange: (value: string) => void;
  mutation: CustomerActions['bulkChangePackage'];
}

/** Bulk change package dialog. */
export function BulkPackageDialog({
  open,
  onClose,
  selected,
  count,
  onDone,
  packageOptions,
  loading,
  value,
  onValueChange,
  mutation,
}: BulkPackageDialogProps) {
  const t = useTranslations();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageIcon className="h-5 w-5 text-amber-500" />
            {t('admin.customers.list.bulkPackage', 'Change Package')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.customers.list.packageHint',
              'Move {n} selected subscribers to another package.',
              { n: count },
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="newPackage" className="text-xs font-semibold">
              {t('admin.customers.list.newPackage', 'New Package')}
            </Label>
            <Select
              value={value || null}
              onValueChange={(val) => onValueChange(val || '')}
              items={labels(packageOptions)}
            >
              <SelectTrigger id="newPackage" className="h-10 text-xs">
                <SelectValue
                  placeholder={
                    loading
                      ? t('admin.customers.list.loadingPackages', 'Loading packages…')
                      : t('admin.customers.list.selectPackage', 'Select package')
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {packageOptions.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {pkg.name}
                    {pkg.price !== null ? ` (৳${pkg.price})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onClose()}>
            {t('admin.customers.list.cancel', 'Cancel')}
          </Button>
          <Button
            size="sm"
            disabled={!value || mutation.isPending}
            onClick={() =>
              mutation.mutate({ ids: selected, packageId: value }, { onSuccess: onDone })
            }
            className="gap-1 bg-amber-700 text-white hover:bg-amber-800"
          >
            <PackageIcon className="h-3.5 w-3.5" />{' '}
            {t('admin.customers.list.applyPackage', 'Apply Package')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BulkAccStatusDialogProps extends BulkDialogBaseProps {
  value: 'conn' | 'disconn';
  onValueChange: (value: 'conn' | 'disconn') => void;
  mutation: CustomerActions['bulkConnStatus'];
}

/** Bulk account (PPPoE secret) status dialog. */
export function BulkAccStatusDialog({
  open,
  onClose,
  selected,
  count,
  onDone,
  value,
  onValueChange,
  mutation,
}: BulkAccStatusDialogProps) {
  const t = useTranslations();
  const accStatusItems: Record<string, string> = {
    conn: t('admin.customers.list.accConn', 'Connected (PPPoE enabled)'),
    disconn: t('admin.customers.list.accDisconn', 'Disconnected (PPPoE disabled)'),
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ToggleLeft className="h-5 w-5 text-emerald-500" />
            {t('admin.customers.list.bulkAccStatus', 'Set Account Status')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.customers.list.accStatusHint',
              'Enable or disable the PPPoE secret of {n} selected accounts on their routers.',
              { n: count },
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="statusLabel" className="text-xs font-semibold">
              {t('admin.customers.list.statusLabel', 'Status')}
            </Label>
            <Select
              value={value}
              onValueChange={(v) => onValueChange(v === 'disconn' ? 'disconn' : 'conn')}
              items={accStatusItems}
            >
              <SelectTrigger id="statusLabel" className="h-10 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="conn">{accStatusItems.conn}</SelectItem>
                <SelectItem value="disconn">{accStatusItems.disconn}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onClose()}>
            {t('admin.customers.list.cancel', 'Cancel')}
          </Button>
          <Button
            size="sm"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ ids: selected, status: value }, { onSuccess: onDone })}
            className="gap-1"
          >
            {t('admin.customers.list.applyStatus', 'Apply Status')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BulkRechargeDialogProps extends BulkDialogBaseProps {
  packageOptions: PackageOption[];
  until: string;
  onUntilChange: (value: string) => void;
  packageId: string;
  onPackageIdChange: (value: string) => void;
  mutation: CustomerActions['bulkRecharge'];
}

/** Bulk recharge (new expiry, optional package) dialog. */
export function BulkRechargeDialog({
  open,
  onClose,
  selected,
  count,
  onDone,
  packageOptions,
  until,
  onUntilChange,
  packageId,
  onPackageIdChange,
  mutation,
}: BulkRechargeDialogProps) {
  const t = useTranslations();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-purple-500" />
            {t('admin.customers.list.rechargeTitle', 'Bulk Recharge Subscribers')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.customers.list.rechargeHint',
              'Set a new expiry for {n} customers. A future date activates and connects them.',
              { n: count },
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="validUntil" className="text-xs font-semibold">
              {t('admin.customers.list.validUntil', 'Valid until')}
            </Label>
            <Input
              id="validUntil"
              type="date"
              value={until}
              onChange={(e) => onUntilChange(e.target.value)}
              className="h-10 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="packageOptional" className="text-xs font-semibold">
              {t('admin.customers.list.packageOptional', 'Package (optional)')}
            </Label>
            <Select
              value={packageId || 'keep'}
              onValueChange={(v) => onPackageIdChange(!v || v === 'keep' ? '' : v)}
              items={{
                keep: t('admin.customers.list.keepPackage', 'Keep current package'),
                ...labels(packageOptions),
              }}
            >
              <SelectTrigger id="packageOptional" className="h-10 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="keep">
                  {t('admin.customers.list.keepPackage', 'Keep current package')}
                </SelectItem>
                {packageOptions.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {pkg.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onClose()}>
            {t('admin.customers.list.cancel', 'Cancel')}
          </Button>
          <Button
            size="sm"
            disabled={!until || mutation.isPending}
            onClick={() =>
              mutation.mutate(
                {
                  ids: selected,
                  willExpire: `${until} 23:59:59`,
                  packageId: packageId || undefined,
                },
                { onSuccess: onDone },
              )
            }
            className="gap-1 bg-purple-600 text-white hover:bg-purple-700"
          >
            <Receipt className="h-3.5 w-3.5" />{' '}
            {t('admin.customers.list.executeRecharge', 'Execute Recharge')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BulkDeleteDialogProps extends BulkDialogBaseProps {
  mutation: CustomerActions['bulkDelete'];
}

/** Bulk delete confirmation dialog. */
export function BulkDeleteDialog({
  open,
  onClose,
  selected,
  count,
  onDone,
  mutation,
}: BulkDeleteDialogProps) {
  const t = useTranslations();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            {t('admin.customers.list.bulkDeleteTitle', 'Delete {n} Customers?', { n: count })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'admin.customers.list.bulkDeleteHint',
              'This action cannot be undone. PPPoE secrets are removed from the routers and the {n} accounts are deleted.',
              { n: count },
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onClose()}>
            {t('admin.customers.list.cancel', 'Cancel')}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(selected, { onSuccess: onDone })}
            className="gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" />{' '}
            {t('admin.customers.list.deleteSelected', 'Delete Selected')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
