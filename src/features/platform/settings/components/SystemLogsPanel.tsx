'use client';

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eraser, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import type { Tone } from '@/components/shared/status-tones';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { formatCount } from '@/lib/format';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { systemApi } from '../api/system.api';
import { Can } from '@/lib/permissions';

const LEVELS = ['ALL', 'ERROR', 'CRITICAL', 'WARNING', 'INFO', 'DEBUG'] as const;
const LEVEL_TONE: Record<string, Tone> = {
  ERROR: 'danger',
  CRITICAL: 'danger',
  WARNING: 'warning',
  INFO: 'info',
  DEBUG: 'neutral',
};
const selectCls = 'h-8 rounded-md border border-input bg-background px-2 text-xs';

/** Log files on the server: view / filter / download / clear (PHP RedisInspector logs tab). */
export function SystemLogsPanel() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [file, setFile] = useState('');
  const [level, setLevel] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const query = { file, level, search };
  const logs = useQuery({
    queryKey: ['platform', 'system', 'logs', query],
    queryFn: ({ signal }) => systemApi.logs(query, signal),
    placeholderData: keepPreviousData,
  });
  const current = logs.data?.fileName || file;

  const clear = useMutation({
    mutationFn: () => systemApi.clearLog(current),
    onSuccess: () => {
      toast.success(t('platform.system.logs.cleared', 'Log file cleared'));
      qc.invalidateQueries({ queryKey: ['platform', 'system', 'logs'] });
    },
  });
  const download = useMutation({ mutationFn: () => systemApi.downloadLog(current) });

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm">{t('platform.system.logs.title', 'Server log files')}</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => logs.refetch()} disabled={logs.isFetching}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> {t('platform.system.logs.refresh', 'Refresh')}
          </Button>
          <Button size="sm" variant="outline" disabled={!current || download.isPending} onClick={() => download.mutate()}>
            <Download className="mr-1.5 h-3.5 w-3.5" /> {t('platform.system.logs.download', 'Download')}
          </Button>
          <Can code="Platform.Monitor.Manage">
            <Button size="sm" variant="outline" disabled={!current || clear.isPending} onClick={() => setConfirmClear(true)}>
              <Eraser className="mr-1.5 h-3.5 w-3.5" /> {t('platform.system.logs.clear', 'Clear')}
            </Button>
          </Can>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t('platform.system.logs.file', 'Log file')}
            className={selectCls}
            value={current}
            onChange={(e) => setFile(e.target.value)}
          >
            {(logs.data?.files ?? []).length === 0 ? <option value="">{t('platform.system.logs.noFiles', 'No log files')}</option> : null}
            {(logs.data?.files ?? []).map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} · {f.size}
              </option>
            ))}
          </select>
          <select aria-label={t('platform.system.logs.level', 'Level')} className={selectCls} value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l === 'ALL' ? t('platform.system.logs.allLevels', 'All levels') : l}
              </option>
            ))}
          </select>
          <Input
            className="h-8 max-w-xs text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('platform.system.logs.search', 'Search in this file…')}
            aria-label={t('platform.system.logs.search', 'Search in this file…')}
          />
          {logs.data ? (
            <span className="text-xs text-muted-foreground">
              {t('platform.system.logs.summary', '{matched} of {total} lines · {size} · {modified}', {
                matched: formatCount(logs.data.matchedLines),
                total: formatCount(logs.data.totalLines),
                size: logs.data.fileSize,
                modified: logs.data.lastModified,
              })}
            </span>
          ) : null}
        </div>

        <div className="max-h-[480px] space-y-1 overflow-y-auto font-mono text-xs">
          {logs.isError ? (
            <p className="py-8 text-center text-destructive">{errorMessage(logs.error)}</p>
          ) : logs.isLoading ? (
            <p className="py-8 text-center text-muted-foreground">{t('common.loading', 'Loading...')}</p>
          ) : (logs.data?.lines ?? []).length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{t('platform.system.logs.empty', 'No matching log lines.')}</p>
          ) : (
            logs.data?.lines.map((l, i) => (
              <div key={`${l.timestamp}-${i}`} className="flex flex-col gap-1 rounded-md border border-border/30 bg-muted/10 p-2 sm:flex-row sm:gap-3">
                <span className="w-40 shrink-0 text-muted-foreground">{l.timestamp}</span>
                <Badge variant="outline" tone={LEVEL_TONE[l.level] ?? 'neutral'} className="w-fit shrink-0 text-xs">
                  {l.level || '—'}
                </Badge>
                <span className="flex-1 break-all text-foreground">{l.message}</span>
              </div>
            ))
          )}
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t('platform.system.logs.clearTitle', 'Clear {file}?', { file: current })}
        description={t('platform.system.logs.clearDesc', 'Every line in this log file is removed. This cannot be undone.')}
        confirmLabel={t('platform.system.logs.clear', 'Clear')}
        destructive
        onConfirm={() => {
          clear.mutate();
          setConfirmClear(false);
        }}
      />
    </Card>
  );
}
