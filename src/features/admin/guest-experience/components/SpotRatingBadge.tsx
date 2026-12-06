'use client';

import { Star } from 'lucide-react';
import { ratingText } from '@/features/marketing/guest-wifi/experience/branding';
import { useSpotRatings } from '../hooks/useGuestExperience';

/** "★ 4.3 (12)" for one spot; nothing while loading or without ratings. */
export function SpotRatingBadge({ spotId }: { spotId: number }) {
  const ratings = useSpotRatings();
  const r = ratings.data?.find((x) => x.spotId === spotId);
  if (!r || r.count === 0) return null;
  return (
    <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
      <span className="text-foreground font-medium tabular-nums">{ratingText(r.average)}</span>
      <span className="tabular-nums">({r.count})</span>
    </span>
  );
}
