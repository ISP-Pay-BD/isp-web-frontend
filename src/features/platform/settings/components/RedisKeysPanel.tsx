'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, KeyRound, RefreshCw } from 'lucide-react';
import { http } from '@/lib/api/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTranslations } from '@/i18n/locale-context';

interface RedisKeyItem {
  key: string;
  kind: string;
  preview: string;
}

interface RedisKeysResp {
  connected: boolean;
  pattern: string;
  keys: RedisKeyItem[];
  truncated: boolean;
  error: string | null;
}

function keyCategory(key: string): string {
  const prefix = key.split(':')[0] ?? 'other';
  return prefix || 'other';
}

export function RedisKeysPanel() {
  const t = useTranslations();
  const [pattern, setPattern] = useState('*');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<'key_asc' | 'key_desc' | 'cat_asc'>('key_asc');
  const [perPage, setPerPage] = useState(25);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<RedisKeyItem | null>(null);

  const keysQuery = useQuery({
    queryKey: ['platform', 'redis', 'keys', pattern],
    queryFn: ({ signal }) =>
      http.get<RedisKeysResp>('/v1/platform/redis/keys', { pattern: pattern || '*', limit: 200 }, signal),
  });

  const allKeys = keysQuery.data?.keys ?? [];
  const categories = useMemo(
    () => Array.from(new Set(allKeys.map((k) => keyCategory(k.key)))).sort(),
    [allKeys],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allKeys.filter(
      (k) =>
        (category === 'all' || keyCategory(k.key) === category) &&
        (!q || k.key.toLowerCase().includes(q) || k.preview.toLowerCase().includes(q)),
    );
    if (sort === 'key_desc') list.sort((a, b) => b.key.localeCompare(a.key));
    else if (sort === 'cat_asc') list.sort((a, b) => keyCategory(a.key).localeCompare(keyCategory(b.key)) || a.key.localeCompare(b.key));
    else list.sort((a, b) => a.key.localeCompare(b.key));
    return list;
  }, [allKeys, category, search, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          {t('platform.system.redis.browserTitle', 'Redis Key Browser')}
        </CardTitle>
        <Button size="sm" variant="ghost" onClick={() => void keysQuery.refetch()} disabled={keysQuery.isFetching}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${keysQuery.isFetching ? 'animate-spin' : ''}`} />
          {t('common.refresh', 'Refresh')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={pattern}
            onChange={(e) => {
              setPattern(e.target.value);
              setPage(1);
            }}
            placeholder="Pattern (*)"
            className="h-8 w-36 font-mono text-xs"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t('platform.system.redis.searchKeys', 'Search keys...')}
            className="h-8 max-w-xs text-xs"
          />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="all">{t('platform.system.redis.allCategories', 'All categories')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="key_asc">Key (A–Z)</option>
            <option value="key_desc">Key (Z–A)</option>
            <option value="cat_asc">Category</option>
          </select>
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>

        {keysQuery.data?.error ? (
          <p className="text-xs text-amber-600">{keysQuery.data.error}</p>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/60 text-left text-muted-foreground">
                <th className="py-2 pr-3">{t('platform.system.redis.colCategory', 'Category')}</th>
                <th className="py-2 pr-3">{t('platform.system.redis.colKey', 'Key')}</th>
                <th className="py-2 pr-3">{t('platform.system.redis.colType', 'Type')}</th>
                <th className="py-2 pr-3">{t('platform.system.redis.colValue', 'Value')}</th>
                <th className="py-2 text-right">{t('common.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    {keysQuery.isLoading ? t('common.loading', 'Loading...') : t('platform.system.redis.noKeys', 'No Redis keys found.')}
                  </td>
                </tr>
              ) : (
                paged.map((k) => (
                  <tr key={k.key}>
                    <td className="py-2 pr-3">
                      <Badge variant="outline" className="text-xs font-mono">
                        {keyCategory(k.key)}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3 font-mono break-all">{k.key}</td>
                    <td className="py-2 pr-3 font-mono text-muted-foreground">{k.kind}</td>
                    <td className="py-2 pr-3 font-mono text-muted-foreground max-w-xs truncate">{k.preview}</td>
                    <td className="py-2 text-right">
                      <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setSelected(k)}>
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 ? (
          <div className="flex items-center justify-end gap-2 text-xs">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              {t('common.previous', 'Previous')}
            </Button>
            <span className="text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              {t('common.next', 'Next')}
            </Button>
          </div>
        ) : null}
      </CardContent>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm break-all">{selected?.key}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            <div className="text-muted-foreground">Type: <span className="font-mono text-foreground">{selected?.kind}</span></div>
            <pre className="max-h-80 overflow-auto rounded-md bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap break-all">
              {selected?.preview}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
