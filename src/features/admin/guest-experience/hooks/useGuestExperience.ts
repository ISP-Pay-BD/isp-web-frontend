import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { camel } from '@/features/admin/guest-wifi/types';
import {
  adBody,
  experienceBody,
  spotBrandingBody,
  type AdFormValues,
  type ExperienceFormValues,
  type SpotBrandingFormValues,
} from '../schemas';
import type {
  AdCampaign,
  AdReportRow,
  AdminGuestDevice,
  AdminIdentity,
  AdminReview,
  ExperienceSettings,
  SpotBranding,
  SpotRating,
} from '../types';

const BASE = '/v1/guest-wifi';

export const experienceKeys = {
  all: ['admin', 'guest-experience'] as const,
  settings: ['admin', 'guest-experience', 'settings'] as const,
  spotBranding: (id: number) => ['admin', 'guest-experience', 'spot-branding', id] as const,
  ads: ['admin', 'guest-experience', 'ads'] as const,
  report: (from: string, to: string) => ['admin', 'guest-experience', 'report', from, to] as const,
  reviews: (p: ReviewParams) => ['admin', 'guest-experience', 'reviews', p] as const,
  ratings: ['admin', 'guest-experience', 'ratings'] as const,
  identities: (p: IdentityParams) => ['admin', 'guest-experience', 'identities', p] as const,
  devices: (phone: string) => ['admin', 'guest-experience', 'devices', phone] as const,
};

export interface ReviewParams {
  spotId: string;
  hidden: string;
  rating: string;
}
export interface IdentityParams {
  status: string;
  phone: string;
}

const get = async <T>(path: string, params?: Record<string, unknown>, signal?: AbortSignal) =>
  camel<T>(await http.get<unknown>(`${BASE}${path}`, params, signal));

export function useExperienceSettings() {
  return useQuery({
    queryKey: experienceKeys.settings,
    queryFn: ({ signal }) => get<ExperienceSettings>('/experience', undefined, signal),
  });
}

export function useSpotBranding(spotId: number | null) {
  return useQuery({
    queryKey: experienceKeys.spotBranding(spotId ?? 0),
    queryFn: ({ signal }) =>
      get<SpotBranding | null>(`/spots/${spotId}/branding`, undefined, signal),
    enabled: !!spotId,
  });
}

export function useAds() {
  return useQuery({
    queryKey: experienceKeys.ads,
    queryFn: ({ signal }) => get<AdCampaign[]>('/ads', undefined, signal),
  });
}

export function useAdReport(from: string, to: string) {
  return useQuery({
    queryKey: experienceKeys.report(from, to),
    queryFn: ({ signal }) =>
      get<AdReportRow[]>('/ads/report', { from: from || undefined, to: to || undefined }, signal),
  });
}

export function useReviews(p: ReviewParams) {
  return useQuery({
    queryKey: experienceKeys.reviews(p),
    queryFn: ({ signal }) =>
      get<AdminReview[]>(
        '/reviews',
        {
          spot_id: p.spotId || undefined,
          hidden: p.hidden || undefined,
          rating: p.rating || undefined,
        },
        signal,
      ),
  });
}

/** Average rating per spot; shared by the spots list and the reviews page. */
export function useSpotRatings() {
  return useQuery({
    queryKey: experienceKeys.ratings,
    queryFn: ({ signal }) => get<SpotRating[]>('/spot-ratings', undefined, signal),
    staleTime: 60_000,
  });
}

export function useIdentities(p: IdentityParams) {
  return useQuery({
    queryKey: experienceKeys.identities(p),
    queryFn: ({ signal }) =>
      get<AdminIdentity[]>(
        '/identities',
        { status: p.status || undefined, phone: p.phone.trim() || undefined },
        signal,
      ),
  });
}

export function useRememberedDevices(phone: string) {
  return useQuery({
    queryKey: experienceKeys.devices(phone),
    queryFn: ({ signal }) =>
      get<AdminGuestDevice[]>('/remembered-devices', { phone: phone.trim() || undefined }, signal),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: experienceKeys.all });
}

export function useSaveExperience() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (v: ExperienceFormValues) =>
      camel<ExperienceSettings>(await http.put<unknown>(`${BASE}/experience`, experienceBody(v))),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useSaveSpotBranding() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ spotId, values }: { spotId: number; values: SpotBrandingFormValues }) =>
      camel<SpotBranding | null>(
        await http.put<unknown>(`${BASE}/spots/${spotId}/branding`, spotBrandingBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useClearSpotBranding() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (spotId: number) => http.delete<unknown>(`${BASE}/spots/${spotId}/branding`),
    onSuccess: done,
  });
}

export function useSaveAd() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: number; values: AdFormValues }) =>
      camel<AdCampaign>(
        id
          ? await http.put<unknown>(`${BASE}/ads/${id}`, adBody(values))
          : await http.post<unknown>(`${BASE}/ads`, adBody(values)),
      ),
    onSuccess: done,
    meta: { silent: true },
  });
}

export function useDeleteAd() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => http.delete<unknown>(`${BASE}/ads/${id}`),
    onSuccess: done,
  });
}

export function useReviewVisibility() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: number; hidden: boolean }) =>
      http.put<unknown>(`${BASE}/reviews/${id}/visibility`, { hidden }),
    onSuccess: done,
  });
}

export function useResetIdentity() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: (guestId: number) => http.delete<unknown>(`${BASE}/identities/${guestId}`),
    onSuccess: done,
  });
}

export function useRevokeDevices() {
  const done = useInvalidate();
  return useMutation({
    mutationFn: async (phone: string) =>
      camel<{ revoked: number }>(
        await http.post<unknown>(`${BASE}/remembered-devices/revoke`, { phone: phone.trim() }),
      ),
    onSuccess: done,
  });
}

export interface OwnerReview {
  spotId: number;
  spotName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** Customer portal: ratings of my hotspots. */
export function useOwnerRatings() {
  return useQuery({
    queryKey: ['customer', 'guest-wifi', 'ratings'] as const,
    queryFn: async ({ signal }) =>
      camel<{ spots: SpotRating[]; recent: OwnerReview[] }>(
        await http.get<unknown>('/v1/portal/guest-wifi/ratings', undefined, signal),
      ),
  });
}
