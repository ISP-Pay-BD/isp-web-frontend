import type { Tone } from '@/components/shared/status-tones';
import type { IdentityMode } from '@/features/marketing/guest-wifi/experience/branding';

export type BackgroundStyle = 'dark' | 'light' | 'solid' | 'gradient' | 'image';

export interface ExperienceSettings {
  identityMode: IdentityMode;
  rememberDays: number;
  adsEnabled: boolean;
  reviewsEnabled: boolean;
  logoUrl: string | null;
  primaryColor: string | null;
  backgroundStyle: BackgroundStyle;
  backgroundValue: string | null;
  welcomeText: string | null;
  termsText: string | null;
}

export interface SpotBranding {
  spotId: number;
  logoUrl: string | null;
  primaryColor: string | null;
  backgroundStyle: BackgroundStyle | null;
  backgroundValue: string | null;
  welcomeText: string | null;
  termsText: string | null;
}

export interface AdCampaign {
  id: number;
  title: string;
  mediaKind: 'image' | 'video';
  mediaUrl: string;
  clickUrl: string | null;
  watchSeconds: number;
  freeMinutes: number;
  dailyCap: number;
  startsOn: string | null;
  endsOn: string | null;
  allSpots: boolean;
  spotIds: number[];
  priority: number;
  active: boolean;
  impressions30d: number;
  completions30d: number;
  createdAt: string;
}

export interface AdReportRow {
  campaignId: number;
  title: string;
  impressions: number;
  completions: number;
  clicks: number;
  minutesGranted: number;
  uniqueGuests: number;
}

export interface AdminReview {
  id: number;
  purchaseId: number;
  spotId: number;
  spotName: string | null;
  phone: string | null;
  rating: number;
  comment: string | null;
  hidden: boolean;
  createdAt: string;
}

export interface SpotRating {
  spotId: number;
  spotName: string;
  average: number | null;
  count: number;
  hiddenCount: number;
}

export type IdentityState = 'none' | 'verified' | 'rejected';

export interface AdminIdentity {
  guestId: number;
  phone: string;
  fullName: string | null;
  nidMasked: string | null;
  dob: string | null;
  status: IdentityState;
  provider: 'none' | 'mock' | 'remote';
  note: string | null;
  attempts: number;
  verifiedAt: string | null;
  lastLoginAt: string | null;
}

export interface AdminGuestDevice {
  id: number;
  phone: string;
  label: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  revokedAt: string | null;
}

export function identityTone(s: IdentityState): Tone {
  return s === 'verified' ? 'success' : s === 'rejected' ? 'danger' : 'neutral';
}

/** completions / impressions as a whole percent, "–" without impressions. */
export function completionRate(impressions: number, completions: number): string {
  if (impressions <= 0) return '–';
  return `${Math.round((completions / impressions) * 100)}%`;
}

/** Is the campaign running on `today` (YYYY-MM-DD)? */
export function campaignLive(a: Pick<AdCampaign, 'active' | 'startsOn' | 'endsOn'>, today: string) {
  if (!a.active) return false;
  if (a.startsOn && a.startsOn.slice(0, 10) > today) return false;
  if (a.endsOn && a.endsOn.slice(0, 10) < today) return false;
  return true;
}
