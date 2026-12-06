'use client';

import { Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { ratingText } from '@/features/marketing/guest-wifi/experience/branding';
import { useOwnerRatings } from '@/features/admin/guest-experience/hooks/useGuestExperience';

/** Spot owner: average guest rating per hotspot and the latest comments. */
export function OwnerRatingsCard() {
  const { t } = useLocale();
  const q = useOwnerRatings();
  const rated = (q.data?.spots ?? []).filter((s) => s.count > 0);
  if (q.isLoading || q.isError || (rated.length === 0 && (q.data?.recent ?? []).length === 0)) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('customer.guestExperience.ratingsTitle', 'What guests say')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="grid gap-2 sm:grid-cols-2">
          {rated.map((s) => (
            <li
              key={s.spotId}
              className="flex items-center justify-between rounded-lg border px-3 py-2"
            >
              <span className="text-sm">{s.spotName}</span>
              <span className="flex items-center gap-1 text-sm">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-medium tabular-nums">{ratingText(s.average)}</span>
                <span className="text-muted-foreground text-xs tabular-nums">({s.count})</span>
              </span>
            </li>
          ))}
        </ul>
        {(q.data?.recent ?? []).length > 0 ? (
          <ul className="divide-y">
            {(q.data?.recent ?? []).map((r, i) => (
              <li key={`${r.spotId}-${r.createdAt}-${i}`} className="space-y-0.5 py-2">
                <p className="flex items-center gap-2 text-xs">
                  <span className="inline-flex">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3 w-3 ${n <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`}
                      />
                    ))}
                  </span>
                  <span className="text-muted-foreground">
                    {r.spotName} · {when(r.createdAt)}
                  </span>
                </p>
                {r.comment ? <p className="text-sm">{r.comment}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
