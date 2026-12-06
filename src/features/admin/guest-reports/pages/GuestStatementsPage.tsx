'use client';

import { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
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
import { ReportsNav } from '../components/ReportsNav';
import { StatementView } from '../components/StatementView';
import {
  downloadOwnerStatement,
  useOwnerMonths,
  useOwners,
  useOwnerStatement,
} from '../hooks/useGuestReports';
import { monthChoices, monthLabel, recentMonths, taka } from '../types';

export function GuestStatementsPage() {
  const { t, locale } = useLocale();
  const owners = useOwners();
  const [ownerId, setOwnerId] = useState('');
  const [month, setMonth] = useState(() => recentMonths(2)[1]);
  const [downloading, setDownloading] = useState(false);
  const owner = ownerId ? Number(ownerId) : null;
  const months = useOwnerMonths(owner);
  const statement = useOwnerStatement(owner, month);
  const choices = useMemo(
    () => monthChoices((months.data ?? []).map((m) => m.month)),
    [months.data],
  );
  const fmtMonth = (m: string) => monthLabel(m, locale === 'bn' ? 'bn-BD' : 'en-US');

  const download = async () => {
    if (!owner) return;
    setDownloading(true);
    try {
      await downloadOwnerStatement(owner, month);
    } catch (e) {
      handleApiError(e);
    } finally {
      setDownloading(false);
    }
  };

  const ownerItems = (owners.data ?? []).map((o) => ({
    value: String(o.id),
    label: `${o.name}${o.username ? ` (${o.username})` : ''}`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestReports.statements.title', 'Owner statements')}
        subtitle={t(
          'admin.guestReports.statements.subtitle',
          'Monthly statement for a spot owner: opening balance, earnings by spot, payouts and closing balance.',
        )}
        breadcrumb={[
          { label: t('admin.guestReports.crumb.dashboard', 'Dashboard'), url: '/admin/dashboard' },
          {
            label: t('admin.guestReports.crumb.guestWifi', 'Guest Wi-Fi'),
            url: '/admin/guest-wifi',
          },
          { label: t('admin.guestReports.nav.statements', 'Owner statements') },
        ]}
        actions={
          <Button onClick={download} disabled={!owner || downloading}>
            <FileDown className="mr-1.5 h-4 w-4" />
            {t('admin.guestReports.statements.pdf', 'Download PDF')}
          </Button>
        }
      />
      <GuestNav />
      <ReportsNav />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="st-owner">{t('admin.guestReports.statements.owner', 'Owner')}</Label>
          <Select
            value={ownerId}
            onValueChange={(x) => setOwnerId(x ? String(x) : '')}
            items={ownerItems}
          >
            <SelectTrigger id="st-owner" className="w-64">
              <SelectValue
                placeholder={t('admin.guestReports.statements.pickOwner', 'Pick an owner')}
              />
            </SelectTrigger>
            <SelectContent>
              {(owners.data ?? []).map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.name}
                  {o.username ? ` (${o.username})` : ''}
                  <span className="text-muted-foreground ml-2 text-xs">{taka(o.balanceCents)}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="st-month">{t('admin.guestReports.statements.month', 'Month')}</Label>
          <Select
            value={month}
            onValueChange={(x) => x && setMonth(String(x))}
            items={choices.map((m) => ({ value: m, label: fmtMonth(m) }))}
          >
            <SelectTrigger id="st-month" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {choices.map((m) => (
                <SelectItem key={m} value={m}>
                  {fmtMonth(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {owners.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestReports.loadFailed', 'Could not load the report')}
          description={owners.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => owners.refetch()}
        />
      ) : !owner ? (
        <EmptyState
          title={
            owners.data && owners.data.length === 0
              ? t('admin.guestReports.statements.noOwners', 'No spot owners yet')
              : t('admin.guestReports.statements.pickOwner', 'Pick an owner')
          }
          description={t(
            'admin.guestReports.statements.pickHint',
            'Statements are for customers whose router runs a guest spot.',
          )}
        />
      ) : statement.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestReports.loadFailed', 'Could not load the report')}
          description={statement.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => statement.refetch()}
        />
      ) : statement.isLoading || !statement.data ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t('admin.guestReports.statements.heading', 'Statement for {month}', {
                month: fmtMonth(statement.data.month),
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <StatementView statement={statement.data} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
