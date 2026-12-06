'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { mapMovieServer } from '../lib/map-movie-server';

/** GET /common/movieservers — the tenant's movie / IPTV servers (any signed-in user of the tenant). */
export function useCustomerMovies(params: { page: number; perPage: number; search: string }) {
  return useQuery({
    queryKey: ['customer', 'movies', params],
    queryFn: async ({ signal }) => {
      const res = await http.getPage<unknown>(
        '/common/movieservers',
        { page: params.page, per_page: params.perPage, search: params.search.trim() || undefined },
        { listKey: 'data', signal },
      );
      return { items: res.items.map(mapMovieServer), meta: res.meta };
    },
    placeholderData: keepPreviousData,
  });
}
