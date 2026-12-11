'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Eye, EyeOff, Star } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { ratingText } from '@/features/marketing/guest-wifi/experience/branding';
import { useReviewVisibility, useReviews, useSpotRatings } from '../hooks/useGuestExperience';
import type { AdminReview } from '../types';

const ALL = '__all__';

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i <= n ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`}
        />
      ))}
    </span>
  );
}

export function GuestReviewsPage() {
  const { t } = useLocale();
  const [spotId, setSpotId] = useState('');
  const [hidden, setHidden] = useState('');
  const [rating, setRating] = useState('');
  const reviews = useReviews({ spotId, hidden, rating });
  const ratings = useSpotRatings();
  const visibility = useReviewVisibility();

  const columns = useMemo<LegacyColumnDef<AdminReview, unknown>[]>(
    () => [
      {
        accessorKey: 'rating',
        header: t('admin.guestExperience.reviews.colRating', 'Rating'),
        cell: ({ row }) => <Stars n={row.original.rating} />,
      },
      {
        accessorKey: 'comment',
        header: t('admin.guestExperience.reviews.colComment', 'Comment'),
        enableHiding: false,
        cell: ({ row }) => (
          <p className="max-w-md text-sm whitespace-pre-line">
            {row.original.comment || (
              <span className="text-muted-foreground">
                {t('admin.guestExperience.reviews.noComment', 'No comment')}
              </span>
            )}
          </p>
        ),
      },
      {
        accessorKey: 'spotName',
        header: t('admin.guestExperience.reviews.colSpot', 'Spot'),
        cell: ({ row }) => <span className="text-xs">{row.original.spotName ?? '—'}</span>,
      },
      {
        accessorKey: 'phone',
        header: t('admin.guestExperience.reviews.colPhone', 'Guest'),
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone ?? '—'}</span>,
      },
      {
        accessorKey: 'createdAt',
        header: t('admin.guestExperience.reviews.colWhen', 'When'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.createdAt)}</span>,
      },
      {
        accessorKey: 'hidden',
        header: t('admin.guestExperience.reviews.colVisible', 'Shown'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.hidden ? 'neutral' : 'success'}>
            {row.original.hidden
              ? t('admin.guestExperience.reviews.hidden', 'Hidden')
              : t('admin.guestExperience.reviews.visible', 'Visible')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Can code="GuestWifi.Configure">
              <Button
                variant="ghost"
                size="sm"
                disabled={visibility.isPending}
                onClick={() =>
                  visibility.mutate(
                    { id: row.original.id, hidden: !row.original.hidden },
                    {
                      onSuccess: () =>
                        toast.success(
                          row.original.hidden
                            ? t('admin.guestExperience.reviews.shown', 'Review shown')
                            : t('admin.guestExperience.reviews.hiddenToast', 'Review hidden'),
                        ),
                    },
                  )
                }
              >
                {row.original.hidden ? (
                  <Eye className="mr-1.5 h-4 w-4" />
                ) : (
                  <EyeOff className="mr-1.5 h-4 w-4" />
                )}
                {row.original.hidden
                  ? t('admin.guestExperience.reviews.show', 'Show')
                  : t('admin.guestExperience.reviews.hide', 'Hide')}
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [t, visibility],
  );

  const spotItems = [
    { value: ALL, label: t('admin.guestWifi.all', 'All') },
    ...(ratings.data ?? []).map((s) => ({ value: String(s.spotId), label: s.spotName })),
  ];
  const visItems = [
    { value: ALL, label: t('admin.guestWifi.all', 'All') },
    { value: 'false', label: t('admin.guestExperience.reviews.visible', 'Visible') },
    { value: 'true', label: t('admin.guestExperience.reviews.hidden', 'Hidden') },
  ];
  const ratingItems = [
    { value: ALL, label: t('admin.guestWifi.all', 'All') },
    ...[5, 4, 3, 2, 1].map((n) => ({
      value: String(n),
      label: t('admin.guestExperience.reviews.nStars', '{n} stars', { n: String(n) }),
    })),
  ];
  const filter = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    items: { value: string; label: string }[],
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || ALL}
        onValueChange={(x) => set(x && x !== ALL ? String(x) : '')}
        items={items}
      >
        <SelectTrigger id={id} className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((i) => (
            <SelectItem key={i.value} value={i.value}>
              {i.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestExperience.reviews.title', 'Guest reviews')}
        subtitle={t(
          'admin.guestExperience.reviews.subtitle',
          'Ratings guests leave after using a pass. Hide anything rude; hidden reviews do not count.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Reviews' },
        ]}
      />
      <GuestNav />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t('admin.guestExperience.reviews.bySpot', 'Rating by spot')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(ratings.data ?? []).filter((r) => r.count > 0).length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t('admin.guestExperience.reviews.noRatings', 'No ratings yet.')}
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(ratings.data ?? [])
                .filter((r) => r.count > 0)
                .map((r) => (
                  <li
                    key={r.spotId}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <span className="text-sm">{r.spotName}</span>
                    <span className="flex items-center gap-1 text-sm">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-medium tabular-nums">{ratingText(r.average)}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        ({r.count})
                      </span>
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        {filter(
          'rv-spot',
          t('admin.guestExperience.reviews.colSpot', 'Spot'),
          spotId,
          setSpotId,
          spotItems,
        )}
        {filter(
          'rv-vis',
          t('admin.guestExperience.reviews.colVisible', 'Shown'),
          hidden,
          setHidden,
          visItems,
        )}
        {filter(
          'rv-rating',
          t('admin.guestExperience.reviews.colRating', 'Rating'),
          rating,
          setRating,
          ratingItems,
        )}
      </div>

      {reviews.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={reviews.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => reviews.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={reviews.data ?? []}
          isLoading={reviews.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('admin.guestExperience.reviews.search', 'Search reviews...')}
          emptyTitle={t('admin.guestExperience.reviews.empty', 'No reviews yet')}
        />
      )}
    </div>
  );
}
