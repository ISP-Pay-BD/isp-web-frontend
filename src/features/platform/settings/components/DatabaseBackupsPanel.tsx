'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DatabaseBackup, Download, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';
import { systemApi } from '../api/system.api';

const KEY = ['platform', 'system', 'database'] as const;

/** Database size, tables and backups — export now / download / delete (PHP RedisInspector database tab). */
export function DatabaseBackupsPanel() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [showTables, setShowTables] = useState(false);
  const [gzip, setGzip] = useState(true);
  const [dropTable, setDropTable] = useState(true);
  const [structureOnly, setStructureOnly] = useState(false);
  const db = useQuery({ queryKey: KEY, queryFn: ({ signal }) => systemApi.database(signal) });

  const exportNow = useMutation({
    mutationFn: () => systemApi.exportDatabase({ gzip, drop_table: dropTable, structure_only: structureOnly }),
    onSuccess: (r) => {
      if (r.status === 'running') {
        // The dump runs in the background on the server; refresh the list
        // a few times so the new file shows up when it is written.
        toast.success(t('platform.system.db.started', 'Backup started. It will appear in the list when it is finished.'));
        for (const ms of [15_000, 60_000, 180_000]) {
          setTimeout(() => qc.invalidateQueries({ queryKey: KEY }), ms);
        }
        return;
      }
      toast.success(t('platform.system.db.exported', 'Backup {file} created', { file: String(r.file_name ?? '') }));
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
  const remove = useMutation({
    mutationFn: (file: string) => systemApi.deleteBackup(file),
    onSuccess: () => {
      toast.success(t('platform.system.db.deleted', 'Backup deleted'));
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
  const download = useMutation({ mutationFn: (file: string) => systemApi.downloadBackup(file) });

  const d = db.data;
  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm">{t('platform.system.db.title', 'Database & backups')}</CardTitle>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <input type="checkbox" checked={gzip} onChange={(e) => setGzip(e.target.checked)} />
            GZIP
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <input type="checkbox" checked={dropTable} onChange={(e) => setDropTable(e.target.checked)} />
            DROP TABLE
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <input type="checkbox" checked={structureOnly} onChange={(e) => setStructureOnly(e.target.checked)} />
            {t('platform.system.db.structureOnly', 'Structure only')}
          </label>
          <Button size="sm" disabled={exportNow.isPending} onClick={() => exportNow.mutate()}>
            {exportNow.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <DatabaseBackup className="mr-1.5 h-3.5 w-3.5" />}
            {exportNow.isPending ? t('platform.system.db.exporting', 'Exporting…') : t('platform.system.db.export', 'Export now')}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {db.isError ? (
          <p className="py-6 text-center text-xs text-destructive">{errorMessage(db.error)}</p>
        ) : !d ? (
          <p className="py-6 text-center text-xs text-muted-foreground">{t('common.loading', 'Loading...')}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-x-6 gap-y-1 border-y border-border/60 py-2 text-xs">
              <span>
                <span className="font-semibold">{d.database}</span> <span className="text-muted-foreground">@ {d.host} · MySQL {d.version}</span>
              </span>
              <span className="text-muted-foreground">{t('platform.system.db.tables', '{n} tables', { n: d.totalTables })}</span>
              <span className="text-muted-foreground">{t('platform.system.db.rows', '{n} rows', { n: d.totalRowsLabel })}</span>
              <span className="text-muted-foreground">{t('platform.system.db.size', '{size} on disk', { size: d.totalSize })}</span>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold">{t('platform.system.db.backups', 'Backups')}</p>
              {d.backups.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">{t('platform.system.db.noBackups', 'No backups on the server yet.')}</p>
              ) : (
                d.backups.map((b) => (
                  <div key={b.name} className="flex flex-wrap items-center gap-3 rounded-md border border-border/40 px-3 py-2 text-xs">
                    <span className="flex-1 break-all font-mono">{b.name}</span>
                    <span className="text-muted-foreground">{b.size}</span>
                    <span className="text-muted-foreground">{b.createdAt}</span>
                    <Button size="sm" variant="ghost" className="h-7 px-2" disabled={download.isPending} onClick={() => download.mutate(b.name)}>
                      <Download className="h-3.5 w-3.5" />
                      <span className="sr-only">{t('platform.system.logs.download', 'Download')}</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" onClick={() => setDeleteTarget(b.name)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="sr-only">{t('common.delete', 'Delete')}</span>
                    </Button>
                  </div>
                ))
              )}
            </div>

            <div>
              <Button size="sm" variant="ghost" className="px-0 text-xs" onClick={() => setShowTables((v) => !v)}>
                {showTables ? t('platform.system.db.hideTables', 'Hide tables') : t('platform.system.db.showTables', 'Show tables')}
              </Button>
              {showTables ? (
                <div className="mt-2 max-h-80 overflow-y-auto rounded-md border border-border/40">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 text-left text-muted-foreground">
                      <tr>
                        <th className="px-3 py-1.5">{t('platform.system.db.colTable', 'Table')}</th>
                        <th className="px-3 py-1.5">{t('platform.system.db.colEngine', 'Engine')}</th>
                        <th className="px-3 py-1.5 text-right">{t('platform.system.db.colRows', 'Rows')}</th>
                        <th className="px-3 py-1.5 text-right">{t('platform.system.db.colSize', 'Size')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.tables.map((tb) => (
                        <tr key={tb.name} className="border-t border-border/30">
                          <td className="px-3 py-1 font-mono">{tb.name}</td>
                          <td className="px-3 py-1 text-muted-foreground">{tb.engine}</td>
                          <td className="px-3 py-1 text-right tabular-nums">{tb.rowsLabel}</td>
                          <td className="px-3 py-1 text-right tabular-nums">{tb.totalSize}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t('platform.system.db.deleteTitle', 'Delete backup {file}?', { file: deleteTarget ?? '' })}
        description={t('platform.system.db.deleteDesc', 'The backup file is removed from the server. This cannot be undone.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </Card>
  );
}
