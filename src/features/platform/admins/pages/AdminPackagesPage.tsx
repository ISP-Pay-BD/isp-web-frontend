'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import Link from 'next/link';
import { Package, Check, X, Plus, Pencil, Trash2 } from 'lucide-react';
import { platformService } from '@/lib/api/services/platform.service';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { PlatformPageHeader } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatBdt, formatCount } from '@/lib/format';
import type { AdminPackageInput, AdminPackageTier } from '@/features/platform/types';
import { useLocale, useTranslations } from '@/i18n/locale-context';
import { intervalLabel, intervalUnit, planTypeLabel } from '../lib/labels';
import {
  adminPackageSchema,
  pricingSettingsSchema,
  type AdminPackageFormValues,
  type PricingSettingsValues,
} from '../schemas/package.schema';
import { Can } from '@/lib/permissions';

const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-3 text-sm';

const EMPTY: AdminPackageFormValues = {
  name: '',
  price: '0',
  pricing_type: 'monthly',
  plan_type: 'fixed',
  max_customers: '0',
  preview_days: '0',
  base_fee: '0',
  per_user_rate: '0',
  min_topup: '0',
  trial_days: '0',
  is_public: true,
  is_active: true,
  sort_order: '0',
  features_text: '',
  assigned_user_id: '',
};

function toInput(p: AdminPackageTier): AdminPackageFormValues {
  return {
    name: p.name,
    price: String(p.priceBdt),
    pricing_type: p.pricingType,
    plan_type: p.planType,
    max_customers: String(p.maxCustomers),
    preview_days: String(p.previewDays),
    base_fee: String(p.baseFee),
    per_user_rate: String(p.perUserRate),
    min_topup: String(p.minTopup),
    trial_days: String(p.trialDays),
    is_public: p.isPublic,
    is_active: p.isActive,
    sort_order: String(p.sortOrder),
    features_text: p.featuresText,
    assigned_user_id: p.assignedUserId == null ? '' : String(p.assignedUserId),
  };
}

function PackageDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AdminPackageTier | null;
}) {
  const { t, te } = useLocale();
  const qc = useQueryClient();
  const form = useForm<AdminPackageFormValues>({ resolver: zodResolver(adminPackageSchema), defaultValues: EMPTY });
  const planType = form.watch('plan_type');

  useEffect(() => {
    if (open) form.reset(editing ? toInput(editing) : EMPTY);
  }, [open, editing, form]);

  const tenantsQuery = useQuery({
    queryKey: ['platform', 'admins', 'list', { role: 'admin', perPage: 100 }],
    queryFn: ({ signal }) => platformService.getAdmins({ role: 'admin', perPage: 100 }, signal),
    enabled: open && planType === 'custom',
  });

  const save = useMutation({
    mutationFn: (v: AdminPackageFormValues) => {
      const payload: AdminPackageInput = {
        ...v,
        price: Number(v.price),
        max_customers: Number(v.max_customers),
        preview_days: Number(v.preview_days),
        base_fee: Number(v.base_fee),
        per_user_rate: Number(v.per_user_rate),
        min_topup: Number(v.min_topup),
        trial_days: Number(v.trial_days),
        sort_order: Number(v.sort_order),
        assigned_user_id: v.plan_type === 'custom' && v.assigned_user_id ? Number(v.assigned_user_id) : null,
      };
      return editing ? platformService.updateAdminPackage(editing.id, payload) : platformService.createAdminPackage(payload);
    },
    onSuccess: () => {
      toast.success(editing ? t('platform.admins.packages.updated', 'Package updated') : t('platform.admins.packages.created', 'Package created'));
      void qc.invalidateQueries({ queryKey: ['platform', 'admins', 'packages'] });
      void qc.invalidateQueries({ queryKey: ['platform', 'tenant-options'] });
      onOpenChange(false);
    },
    onError: (err) => handleApiError(err, form.setError as never),
  });

  const err = form.formState.errors;
  const errorOf = (key: keyof AdminPackageFormValues) => {
    const message = err[key]?.message;
    return typeof message === 'string' ? <p className="text-xs text-destructive">{te(message)}</p> : null;
  };
  const invalid = (key: keyof AdminPackageFormValues) => Boolean(err[key]) || undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? t('platform.admins.packages.editTitle', 'Edit {name}', { name: editing.name }) : t('platform.admins.packages.newTitle', 'New admin package')}</DialogTitle>
        </DialogHeader>
        <form id="package-form" noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pkg-name">{t('platform.admins.packages.fieldName', 'Name')}</Label>
            <Input id="pkg-name" {...form.register('name')} aria-invalid={invalid('name')} />
            {errorOf('name')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkg-plan-type">{t('platform.admins.packages.fieldPlanType', 'Plan type')}</Label>
            <select id="pkg-plan-type" className={selectClass} {...form.register('plan_type')}>
              <option value="fixed">{planTypeLabel(t, 'fixed', true)}</option>
              <option value="payg">{planTypeLabel(t, 'payg', true)}</option>
              <option value="custom">{planTypeLabel(t, 'custom', true)}</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkg-pricing">{t('platform.admins.packages.fieldInterval', 'Billing interval')}</Label>
            <select id="pkg-pricing" className={selectClass} {...form.register('pricing_type')}>
              <option value="weekly">{intervalLabel(t, 'weekly')}</option>
              <option value="monthly">{intervalLabel(t, 'monthly')}</option>
              <option value="yearly">{intervalLabel(t, 'yearly')}</option>
            </select>
          </div>
          {planType === 'payg' ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-base">{t('platform.admins.packages.fieldBaseFee', 'Base fee (৳ / cycle)')}</Label>
                <Input id="pkg-base" type="number" step="0.01" min={0} {...form.register('base_fee')} aria-invalid={invalid('base_fee')} />
                {errorOf('base_fee')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-rate">{t('platform.admins.packages.fieldRate', 'Per-subscriber rate (৳)')}</Label>
                <Input id="pkg-rate" type="number" step="0.01" min={0} {...form.register('per_user_rate')} aria-invalid={invalid('per_user_rate')} />
                {errorOf('per_user_rate')}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pkg-topup">{t('platform.admins.packages.fieldTopup', 'Minimum wallet top-up (৳)')}</Label>
                <Input id="pkg-topup" type="number" step="0.01" min={0} {...form.register('min_topup')} aria-invalid={invalid('min_topup')} />
                {errorOf('min_topup')}
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="pkg-price">{t('platform.admins.packages.fieldPrice', 'Price (৳)')}</Label>
              <Input id="pkg-price" type="number" step="0.01" min={0} {...form.register('price')} aria-invalid={invalid('price')} />
              {errorOf('price')}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="pkg-days">{t('platform.admins.packages.fieldPreview', 'Free preview days (used when trial is 0)')}</Label>
            <Input id="pkg-days" type="number" min={0} {...form.register('preview_days')} aria-invalid={invalid('preview_days')} />
            {errorOf('preview_days')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkg-cap">{t('platform.admins.packages.fieldCap', 'Subscriber cap (0 = no cap)')}</Label>
            <Input id="pkg-cap" type="number" min={0} {...form.register('max_customers')} aria-invalid={invalid('max_customers')} />
            {errorOf('max_customers')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkg-trial">{t('platform.admins.packages.fieldTrial', 'Trial days')}</Label>
            <Input id="pkg-trial" type="number" min={0} {...form.register('trial_days')} aria-invalid={invalid('trial_days')} />
            {errorOf('trial_days')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkg-sort">{t('platform.admins.packages.fieldSort', 'Sort order')}</Label>
            <Input id="pkg-sort" type="number" min={0} {...form.register('sort_order')} aria-invalid={invalid('sort_order')} />
            {errorOf('sort_order')}
          </div>
          {planType === 'custom' ? (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pkg-assigned">{t('platform.admins.packages.fieldAssigned', 'Assigned tenant admin')}</Label>
              <select id="pkg-assigned" className={selectClass} {...form.register('assigned_user_id')}>
                <option value="">{t('platform.admins.packages.selectTenantAdmin', 'Select a tenant admin')}</option>
                {(tenantsQuery.data?.items ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.organizationName ?? a.name} — {a.email}
                  </option>
                ))}
              </select>
              {errorOf('assigned_user_id')}
            </div>
          ) : null}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pkg-features">{t('platform.admins.packages.fieldFeatures', 'Features (one per line; “+ ” included, “- ” excluded)')}</Label>
            <Textarea id="pkg-features" rows={4} {...form.register('features_text')} className="font-mono text-xs" />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/40 p-3">
            <span className="text-sm">{t('status.active', 'Active')}</span>
            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => <Switch aria-label={t('status.active', 'Active')} checked={field.value} onCheckedChange={(v) => field.onChange(v)} />}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/40 p-3">
            <span className="text-sm">{t('platform.admins.packages.showPublic', 'Shown on public pricing')}</span>
            <Controller
              control={form.control}
              name="is_public"
              render={({ field }) => (
                <Switch
                  aria-label={t('platform.admins.packages.showPublic', 'Shown on public pricing')}
                  checked={field.value}
                  disabled={planType === 'custom'}
                  onCheckedChange={(v) => field.onChange(v)}
                />
              )}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button type="submit" form="package-form" disabled={save.isPending}>
            {save.isPending ? t('platform.admins.billing.saving', 'Saving…') : editing ? t('platform.admins.packages.saveChanges', 'Save changes') : t('platform.admins.packages.createPackage', 'Create package')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PricingSettings({ months, percent }: { months: number; percent: number }) {
  const { t, te } = useLocale();
  const qc = useQueryClient();
  // `values` re-syncs the inputs whenever the saved settings change (as the old effect did).
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PricingSettingsValues>({
    resolver: zodResolver(pricingSettingsSchema),
    values: { months: String(months), percent: String(percent) },
  });
  const m = watch('months');
  const p = watch('percent');
  const errorOf = (key: keyof PricingSettingsValues) => {
    const message = errors[key]?.message;
    return typeof message === 'string' ? <p className="text-xs text-destructive">{te(message)}</p> : null;
  };

  const save = useMutation({
    mutationFn: (v: PricingSettingsValues) =>
      platformService.savePricingSettings({ yearly_discount_months: Number(v.months), yearly_discount_percent: Number(v.percent) }),
    onSuccess: () => {
      toast.success(t('platform.admins.packages.discountSaved', 'Yearly discount saved'));
      void qc.invalidateQueries({ queryKey: ['platform', 'admins', 'packages'] });
      void qc.invalidateQueries({ queryKey: ['platform', 'settings'] });
    },
  });

  return (
    <Card className="border-border/60 bg-primary/5">
      <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <CardContent className="flex flex-wrap items-end gap-4 p-4 text-sm">
        <div className="min-w-[220px] flex-1">
          <span className="font-semibold">{t('platform.admins.packages.yearlyDiscount', 'Yearly discount:')}</span>{' '}
          {t('platform.admins.packages.yearlySummary', 'pay for {paid} months, get {free} months free ({percent}% savings shown on pricing)', {
            paid: Math.max(0, 12 - Number(m || 0)),
            free: Number(m || 0),
            percent: Number(p || 0),
          })}
        </div>
        <div className="space-y-1">
          <Label htmlFor="ym" className="text-xs">{t('platform.admins.packages.freeMonths', 'Free months (0–11)')}</Label>
          <Input id="ym" type="number" min={0} max={11} {...register('months')} aria-invalid={Boolean(errors.months) || undefined} className="h-8 w-24" />
          {errorOf('months')}
        </div>
        <div className="space-y-1">
          <Label htmlFor="yp" className="text-xs">{t('platform.admins.packages.badgePercent', 'Badge % (0–99)')}</Label>
          <Input id="yp" type="number" min={0} max={99} {...register('percent')} aria-invalid={Boolean(errors.percent) || undefined} className="h-8 w-24" />
          {errorOf('percent')}
        </div>
        <Can code="Platform.Packages.Edit">
          <Button type="submit" size="sm" disabled={save.isPending}>
            {save.isPending ? t('platform.admins.billing.saving', 'Saving…') : t('platform.admins.packages.saveDiscount', 'Save discount')}
          </Button>
        </Can>
      </CardContent>
      </form>
    </Card>
  );
}

export function AdminPackagesPage() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPackageTier | null>(null);
  const [deleting, setDeleting] = useState<AdminPackageTier | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'admins', 'packages'],
    queryFn: ({ signal }) => platformService.getAdminPackages(signal),
  });

  const remove = useMutation({
    mutationFn: (id: string) => platformService.deleteAdminPackage(id),
    onSuccess: () => {
      toast.success(t('platform.admins.packages.deleted', 'Package deleted'));
      void qc.invalidateQueries({ queryKey: ['platform', 'admins', 'packages'] });
    },
    onSettled: () => setDeleting(null),
  });

  if (isLoading) return <PageSkeleton variant="cards" rows={4} />;
  if (error || !data) {
    return (
      <EmptyState variant="error"
        title={t('platform.admins.packages.loadFailed', 'Failed to load packages')}
        description={error instanceof Error ? error.message : t('platform.admins.packages.loadFailedHint', 'Could not retrieve admin package tiers.')}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.admins.list.adminPackages', 'Admin Packages')}
        subtitle={t('platform.admins.packages.subtitle', 'Subscription tiers for ISP tenants — pricing, billing period and subscriber caps')}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('common.crumb.admins', 'Admins'), href: '/platform/admins' },
          { label: t('platform.admins.packages.crumb', 'Packages') },
        ]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" render={<Link href="/platform/admins" />}>
                {t('platform.admins.packages.backToAdmins', 'Back to Admins')}
              </Button>
            <Can code="Platform.Packages.Create">
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" /> {t('platform.admins.packages.newPackage', 'New package')}
              </Button>
            </Can>
          </div>
        }
      />

      <PricingSettings months={data.yearlyDiscountMonths} percent={data.yearlyDiscountPercent} />

      {data.items.length === 0 ? (
        <EmptyState title={t('platform.admins.packages.emptyTitle', 'No admin packages yet')} description={t('platform.admins.packages.emptyHint', 'Create the first tier tenants can subscribe to.')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {data.items.map((pkg) => (
            <Card key={pkg.id} className="border-border/60 flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-4 w-4 text-primary" />
                    {pkg.name}
                  </CardTitle>
                  <Badge variant={pkg.isActive ? 'default' : 'secondary'} className="text-xs">
                    {pkg.isActive ? t('status.active', 'Active') : t('status.inactive', 'Inactive')}
                  </Badge>
                </div>
                {pkg.planType === 'payg' ? (
                  <div className="text-lg font-bold text-primary">
                    ৳{formatBdt(pkg.baseFee)}
                    <span className="text-sm font-normal text-muted-foreground">{t('platform.admins.packages.perSubscriber', ' + ৳{rate}/subscriber', { rate: formatBdt(pkg.perUserRate) })}</span>
                  </div>
                ) : (
                  <div className="text-2xl font-bold text-primary">
                    ৳{formatBdt(pkg.priceBdt)}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{intervalUnit(t, pkg.pricingType)}
                    </span>
                  </div>
                )}
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <Badge variant="outline" className="uppercase">{planTypeLabel(t, pkg.planType)}</Badge>
                  <Badge variant="outline" className="capitalize">{intervalLabel(t, pkg.pricingType)}</Badge>
                  {!pkg.isPublic ? <Badge variant="outline">{t('platform.admins.packages.hidden', 'Hidden')}</Badge> : null}
                  {pkg.trialDays > 0 ? <Badge variant="outline">{t('platform.admins.packages.trialBadge', '{n}-day trial', { n: pkg.trialDays })}</Badge> : null}
                </div>
                <div className="text-xs text-muted-foreground">
                  {pkg.maxCustomers > 0 ? t('platform.admins.packages.upTo', 'Up to {n} subscribers', { n: formatCount(pkg.maxCustomers) }) : t('platform.admins.packages.noCap', 'No subscriber cap')}
                </div>
                <div className="text-xs font-medium">{t('platform.admins.packages.tenantCount', '{n} tenant(s) on this package', { n: pkg.tenantCount })}</div>
                {pkg.features.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {pkg.features.map((f) => (
                      <li key={f.label} className="flex items-start gap-1.5">
                        {f.included ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <span className={f.included ? '' : 'text-muted-foreground line-through'}>{f.label}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
              <div className="flex justify-end gap-1.5 border-t border-border/40 px-4 py-2">
                <Can code="Platform.Packages.Edit">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-xs"
                    onClick={() => {
                      setEditing(pkg);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="mr-1 h-3.5 w-3.5" /> {t('common.edit', 'Edit')}
                  </Button>
                </Can>
                <Can code="Platform.Packages.Delete">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-xs text-destructive hover:text-destructive"
                    disabled={pkg.tenantCount > 0}
                    title={pkg.tenantCount > 0 ? t('platform.admins.packages.moveTenants', 'Move tenants off this package before deleting it') : undefined}
                    onClick={() => setDeleting(pkg)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> {t('common.delete', 'Delete')}
                  </Button>
                </Can>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PackageDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? t('platform.admins.packages.deleteTitle', 'Delete {name}?', { name: deleting.name }) : t('platform.admins.packages.deletePackage', 'Delete package')}
        description={t('platform.admins.packages.deleteDesc', 'This tier is removed permanently. Tenants cannot pick it any more.')}
        confirmLabel={remove.isPending ? t('platform.admins.packages.deleting', 'Deleting…') : t('platform.admins.packages.deletePackage', 'Delete package')}
        destructive
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </div>
  );
}
