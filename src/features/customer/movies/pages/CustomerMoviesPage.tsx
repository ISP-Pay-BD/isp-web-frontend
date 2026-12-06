'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Film, Search, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  CustomerEmptyState,
  CustomerErrorState,
  CustomerLoadingSkeleton,
  CustomerPageShell,
} from '@/features/customer/shared';
import { useTranslations } from '@/i18n/locale-context';
import { useCustomerMovies } from '../hooks/use-customer-movies';
import { safeExternalUrl } from '../lib/map-movie-server';

const PAGE_SIZE = 24;

/** "Live TV & Movies" — the tenant's movie / IPTV servers (PHP customer sidebar → `movie-servers`). */
export function CustomerMoviesPage() {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, error, refetch, isFetching } = useCustomerMovies({ page, perPage: PAGE_SIZE, search });
  const title = t('customer.movies.title', 'Live TV & Movies');
  const crumbs = [{ label: t('customer.common.crumb', 'Customer'), href: '/customer/dashboard' }, { label: title }];

  if (isLoading) {
    return (
      <CustomerPageShell title={title} breadcrumbs={crumbs}>
        <CustomerLoadingSkeleton variant="news" />
      </CustomerPageShell>
    );
  }
  if (isError || !data) {
    return (
      <CustomerPageShell title={title} breadcrumbs={crumbs}>
        <CustomerErrorState message={error?.message || undefined} onRetry={() => refetch()} />
      </CustomerPageShell>
    );
  }

  return (
    <CustomerPageShell
      title={title}
      subtitle={t('customer.movies.subtitle', 'Free movie and TV servers from your provider — open them on this connection.')}
      breadcrumbs={crumbs}
    >
      <div className="space-y-6">
        <div className="relative max-w-md">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2" />
          <Input
            type="search"
            placeholder={t('customer.movies.search', 'Search servers…')}
            aria-label={t('customer.movies.search', 'Search servers…')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-11 pl-10"
          />
        </div>

        {data.items.length === 0 ? (
          <CustomerEmptyState
            icon={<Film className="text-muted-foreground/60 h-10 w-10" />}
            title={t('customer.movies.empty', 'No servers yet')}
            description={
              search
                ? t('customer.movies.emptySearch', 'No server matches your search.')
                : t('customer.movies.emptyNone', 'Your provider has not added any movie or TV servers.')
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map((s) => {
              const href = safeExternalUrl(s.url);
              return (
                <Card key={s.id} className="flex flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    {s.imageUrl ? (
                      // User-uploaded / remote image on an arbitrary host; next/image needs a remotePatterns entry, so keep <img>.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.imageUrl} alt="" className="border-border/60 h-12 w-12 rounded-xl border object-cover" />
                    ) : (
                      <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-xl">
                        <Film className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-foreground truncate font-semibold">{s.name}</h3>
                      {s.rating !== null ? (
                        <div className="mt-0.5 flex items-center gap-0.5" aria-label={t('customer.movies.rating', 'Rated {n} of 5', { n: s.rating })}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className={`h-3.5 w-3.5 ${n <= Math.round(s.rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {s.details ? <p className="text-muted-foreground line-clamp-3 text-sm">{s.details}</p> : null}
                  <div className="mt-auto">
                    {href ? (
                      <Button className="h-11 w-full gap-2" render={<a href={href} target="_blank" rel="noopener noreferrer" />}>
                        <ExternalLink className="h-4 w-4" /> {t('customer.movies.open', 'Open server')}
                      </Button>
                    ) : (
                      <p className="text-muted-foreground text-xs">{t('customer.movies.noLink', 'No link available')}</p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {data.meta.totalPages > 1 ? (
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" size="sm" disabled={page <= 1 || isFetching} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" /> {t('common.previous', 'Previous')}
            </Button>
            <span className="text-muted-foreground text-sm">
              {t('customer.movies.page', 'Page {page} of {total}', { page, total: data.meta.totalPages })}
            </span>
            <Button variant="outline" size="sm" disabled={page >= data.meta.totalPages || isFetching} onClick={() => setPage((p) => p + 1)}>
              {t('common.next', 'Next')} <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </CustomerPageShell>
  );
}
