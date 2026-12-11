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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { AdFormDialog } from '../components/AdFormDialog';
import { useAdReport, useAds, useDeleteAd } from '../hooks/useGuestExperience';
import { campaignLive, completionRate, type AdCampaign, type AdReportRow } from '../types';

function today() {
  // Bangladesh day, like the backend caps.
  return new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
}

export function GuestAdsPage() {
  const { t } = useLocale();
  const ads = useAds();
  const remove = useDeleteAd();
  const [editing, setEditing] = useState<AdCampaign | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<AdCampaign | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const report = useAdReport(from, to);
  const day = today();

  const columns = useMemo<LegacyColumnDef<AdCampaign, unknown>[]>(
    () => [
      {
        accessorKey: 'title',
        header: t('admin.guestExperience.ads.colTitle', 'Campaign'),
        enableHiding: false,
        cell: ({ row }) => (
          <div>
            <p className="text-foreground text-sm font-medium">{row.original.title}</p>
            <p className="text-muted-foreground text-xs">
              {row.original.mediaKind === 'video'
                ? t('admin.guestExperience.ads.video', 'Video')
                : t('admin.guestExperience.ads.image', 'Image')}
              {' · '}
              {row.original.allSpots
                ? t('admin.guestExperience.ads.allSpots', 'All spots')
                : t('admin.guestExperience.ads.someSpots', '{n} spots', {
                    n: String(row.original.spotIds.length),
                  })}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'watchSeconds',
        header: t('admin.guestExperience.ads.colDeal', 'Deal'),
        cell: ({ row }) => (
          <span className="text-xs">
            {t('admin.guestExperience.ads.deal', '{s}s ad → {n} min, {cap}× a day', {
              s: String(row.original.watchSeconds),
              n: String(row.original.freeMinutes),
              cap: String(row.original.dailyCap),
            })}
          </span>
        ),
      },
      {
        accessorKey: 'startsOn',
        header: t('admin.guestExperience.ads.colDates', 'Dates'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.startsOn?.slice(0, 10) ?? '…'} →{' '}
            {row.original.endsOn?.slice(0, 10) ?? '…'}
          </span>
        ),
      },
      {
        accessorKey: 'impressions30d',
        header: t('admin.guestExperience.ads.col30d', 'Last 30 days'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.completions30d}/{row.original.impressions30d} (
            {completionRate(row.original.impressions30d, row.original.completions30d)})
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: t('admin.guestExperience.ads.colStatus', 'Status'),
        cell: ({ row }) => {
          const live = campaignLive(row.original, day);
          return (
            <Badge variant="outline" tone={live ? 'success' : 'neutral'}>
              {live
                ? t('admin.guestExperience.ads.live', 'Running')
                : row.original.active
                  ? t('admin.guestExperience.ads.scheduled', 'Out of dates')
                  : t('admin.guestExperience.ads.off', 'Off')}
            </Badge>
          );
        },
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
    [t, day],
  );

  const reportColumns = useMemo<LegacyColumnDef<AdReportRow, unknown>[]>(
    () => [
      {
        accessorKey: 'title',
        header: t('admin.guestExperience.ads.colTitle', 'Campaign'),
        enableHiding: false,
      },
      {
        accessorKey: 'impressions',
        header: t('admin.guestExperience.ads.impressions', 'Shown'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.impressions}</span>,
      },
      {
        accessorKey: 'completions',
        header: t('admin.guestExperience.ads.completions', 'Watched'),
        cell: ({ row }) => (
          <span className="font-mono text-sm">
            {row.original.completions} (
            {completionRate(row.original.impressions, row.original.completions)})
          </span>
        ),
      },
      {
        accessorKey: 'clicks',
        header: t('admin.guestExperience.ads.clicks', 'Tapped'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.clicks}</span>,
      },
      {
        accessorKey: 'uniqueGuests',
        header: t('admin.guestExperience.ads.guests', 'Guests'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.uniqueGuests}</span>,
      },
      {
        accessorKey: 'minutesGranted',
        header: t('admin.guestExperience.ads.minutes', 'Free minutes given'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.minutesGranted}</span>,
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestExperience.ads.title', 'Ads for free minutes')}
        subtitle={t(
          'admin.guestExperience.ads.subtitle',
          'Guests watch a short ad and get free minutes. The server times every view.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Ads' },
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
              {t('admin.guestExperience.ads.add', 'New campaign')}
            </Button>
          </Can>
        }
      />
      <GuestNav />
      {ads.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={ads.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => ads.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={ads.data ?? []}
          isLoading={ads.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestExperience.ads.search', 'Search campaigns...')}
          emptyTitle={t('admin.guestExperience.ads.empty', 'No ad campaigns yet')}
          emptyDescription={t(
            'admin.guestExperience.ads.emptyDesc',
            'Add a campaign and turn on "Free minutes for watching ads" on the Captive page tab.',
          )}
        />
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-3">
          <CardTitle className="text-base">
            {t('admin.guestExperience.ads.report', 'Report')}
          </CardTitle>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rep-from">{t('admin.guestExperience.ads.from', 'From')}</Label>
              <Input
                id="rep-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rep-to">{t('admin.guestExperience.ads.to', 'To')}</Label>
              <Input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {report.isError ? (
            <p className="text-destructive text-sm">{report.error?.message}</p>
          ) : (
            <DataTable
              columns={reportColumns}
              data={report.data ?? []}
              isLoading={report.isLoading}
              getRowId={(r) => String(r.campaignId)}
              emptyTitle={t('admin.guestExperience.ads.reportEmpty', 'No views in these dates')}
            />
          )}
        </CardContent>
      </Card>

      <AdFormDialog open={formOpen} onOpenChange={setFormOpen} ad={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.guestExperience.ads.deleteTitle', 'Delete this campaign?')}
        description={t(
          'admin.guestExperience.ads.deleteDesc',
          'A campaign that guests already watched is switched off instead of deleted.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () =>
              toast.success(t('admin.guestExperience.ads.deleted', 'Campaign removed')),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
