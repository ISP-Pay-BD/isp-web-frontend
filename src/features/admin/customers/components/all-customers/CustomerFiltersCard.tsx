'use client';

import { Search, Wifi, Server, Package as PackageIcon, MapPin, RotateCcw, Calendar, X } from 'lucide-react';

import type { CustomerListUrlState, CustomerListUrlUpdate, QuickStatus } from '../../hooks/use-customer-list-url';
import type { CustomerSummary, PackageOption, SelectOption } from '../../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { labels } from './list-helpers';

interface CustomerFiltersCardProps {
  state: CustomerListUrlState;
  update: CustomerListUrlUpdate;
  searchInput: string;
  setSearchInput: (value: string) => void;
  summary: CustomerSummary | undefined;
  areaOptions: SelectOption[];
  subAreaOptions: SelectOption[];
  packageOptions: PackageOption[];
  routerOptions: SelectOption[];
  activeFilterCount: number;
  totalRows: number;
  clearFilters: () => void;
}

/** Multi-facet toolbar: search, quick status pills, reseller chip and the dropdown filters. */
export function CustomerFiltersCard({
  state,
  update,
  searchInput,
  setSearchInput,
  summary,
  areaOptions,
  subAreaOptions,
  packageOptions,
  routerOptions,
  activeFilterCount,
  totalRows,
  clearFilters,
}: CustomerFiltersCardProps) {
  const t = useTranslations();
  const statusFilter = state.status;
  const count = (n: number | undefined) => (summary ? n ?? 0 : '…');
  const connItems: Record<string, string> = {
    all: t('admin.customers.list.allProtocols', 'All Protocols'),
    pppoe: 'PPPoE',
    static: t('admin.customers.list.staticIp', 'Static IP (corporate)'),
  };
  const expiryItems: Record<string, string> = {
    all: t('admin.customers.list.allExpiry', 'All Expiry Cycles'),
    expired_today: t('admin.customers.list.expiredToday', 'Expired Today'),
    expired_7: t('admin.customers.list.expired7', 'Expired (Last 7 Days)'),
    due_today: t('admin.customers.list.dueToday', 'Due Today'),
    due_3: t('admin.customers.list.due3', 'Due in 3 Days'),
    due_7: t('admin.customers.list.due7', 'Due in 7 Days'),
    paid_7: t('admin.customers.list.paid7', 'Paid (7+ Days Left)'),
  };

  return (
    <Card className="border-border/70 shadow-2xs bg-card">
      <CardContent className="p-4 space-y-3">
        {/* Top Row: Search & Quick Status Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('admin.customers.list.searchPlaceholder', 'Search by name, mobile, email, PPPoE username or ID...')}
              aria-label={t('admin.customers.list.searchLabel', 'Search customers')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-9 h-10 text-sm bg-background border-border/60 rounded-lg shadow-inner"
            />
            {searchInput && (
              <button
                type="button"
                aria-label={t('admin.customers.list.clearSearch', 'Clear search')}
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/60">
            {(
              [
                { key: 'all', label: t('admin.customers.list.pillAll', 'All'), n: summary?.total, className: '' },
                { key: 'active', label: t('admin.customers.status.active', 'Active'), n: undefined, className: '' },
                { key: 'online', label: t('admin.customers.status.online', 'Online'), n: summary?.online, className: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
                { key: 'offline', label: t('admin.customers.status.offline', 'Offline'), n: summary?.offline, className: 'text-muted-foreground', dot: 'bg-muted-foreground/40' },
                { key: 'expired', label: t('admin.customers.status.expired', 'Expired'), n: summary?.expired, className: 'text-rose-500', dot: 'bg-rose-500' },
                { key: 'suspended', label: t('admin.customers.status.disconnected', 'Disconnected'), n: summary?.disconnected, className: 'text-amber-500' },
              ] as { key: QuickStatus; label: string; n?: number; className: string; dot?: string }[]
            ).map((pill) => (
              <Button
                key={pill.key}
                type="button"
                size="sm"
                variant={statusFilter === pill.key ? 'default' : 'ghost'}
                aria-pressed={statusFilter === pill.key}
                onClick={() => update({ status: pill.key })}
                className={cn('text-xs h-8 px-2.5', statusFilter !== pill.key && pill.className)}
              >
                {pill.dot && <span className={cn('mr-1 h-1.5 w-1.5 rounded-full', pill.dot)} />}
                {pill.label}
                {pill.n !== undefined ? ` (${count(pill.n)})` : ''}
              </Button>
            ))}
          </div>
        </div>

        {/* Reseller scope chip (set by the hierarchy view) */}
        {state.reseller ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{t('admin.customers.list.resellerScope', 'Showing customers of reseller')}</span>
            <Badge variant="outline" className="gap-1 font-mono">
              #{state.reseller}
              <button type="button" aria-label={t('admin.customers.list.removeReseller', 'Remove reseller filter')} onClick={() => update({ resellerId: null })} className="hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          </div>
        ) : null}

        {/* Bottom Row: Detailed Dropdown Filters (Area, Package, Router, Protocol, Expiry) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 pt-2 border-t border-border/40">
          <Select value={state.area} onValueChange={(val) => update({ area: val || 'all', subArea: null })} items={{ all: t('admin.customers.list.allAreas', 'All Coverage Areas'), ...labels(areaOptions) }}>
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <MapPin className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allAreasShort', 'All Areas')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.customers.list.allAreas', 'All Coverage Areas')}</SelectItem>
              {areaOptions.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={state.subArea}
            onValueChange={(val) => update({ subArea: val || 'all' })}
            disabled={state.area === 'all' || subAreaOptions.length === 0}
            items={{ all: t('admin.customers.list.allSubAreas', 'All Sub-areas'), ...labels(subAreaOptions) }}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <MapPin className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allSubAreas', 'All Sub-areas')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.customers.list.allSubAreas', 'All Sub-areas')}</SelectItem>
              {subAreaOptions.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={state.pkg} onValueChange={(val) => update({ package: val || 'all' })} items={{ all: t('admin.customers.list.allPackages', 'All Packages'), ...labels(packageOptions) }}>
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <PackageIcon className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allPackages', 'All Packages')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.customers.list.allPackages', 'All Packages')}</SelectItem>
              {packageOptions.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                  {p.price !== null ? ` — ৳${p.price}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={state.router} onValueChange={(val) => update({ router: val || 'all' })} items={{ all: t('admin.customers.list.allRouters', 'All Routers'), ...labels(routerOptions) }}>
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <Server className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allRouters', 'All Routers')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.customers.list.allRouters', 'All Routers')}</SelectItem>
              {routerOptions.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={state.conn} onValueChange={(val) => update({ conn: val || 'all' })} items={connItems}>
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <Wifi className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allProtocols', 'All Protocols')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{connItems.all}</SelectItem>
              <SelectItem value="pppoe">{connItems.pppoe}</SelectItem>
              <SelectItem value="static">{connItems.static}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={state.expiry} onValueChange={(val) => update({ expiry: val || 'all' })} items={expiryItems}>
            <SelectTrigger className="h-9 text-xs bg-background border-border/60">
              <Calendar className="h-3 w-3 mr-1 text-muted-foreground shrink-0" />
              <SelectValue placeholder={t('admin.customers.list.allExpiryShort', 'All Expiry')} />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(expiryItems).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {activeFilterCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="h-9 text-xs font-medium border-border/80 text-muted-foreground hover:text-foreground col-span-2 sm:col-span-3 lg:col-span-1 gap-1"
            >
              <RotateCcw className="h-3 w-3" /> {t('admin.customers.list.reset', 'Reset ({n})', { n: activeFilterCount })}
            </Button>
          ) : (
            <div className="hidden lg:flex items-center justify-end text-xs text-muted-foreground pr-2 font-mono">{t('admin.customers.list.records', '{n} records', { n: totalRows })}</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
