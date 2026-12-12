'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { platformService } from '@/lib/api/services/platform.service';
import { http, saveBlob } from '@/lib/api/client';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { PlatformPageHeader } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Folder, File, ChevronRight, FolderPlus, RefreshCw, Eye, Download, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from '@/i18n/locale-context';

const VIEWABLE_EXTS = new Set(['txt', 'log', 'json', 'md', 'csv', 'xml', 'yaml', 'yml', 'sql', 'ini', 'conf', 'html', 'css', 'js']);

function formatSize(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileManagerPage() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [currentPath, setCurrentPath] = useState('');
  const [enableDelete, setEnableDelete] = useState(false);
  const [mkdirOpen, setMkdirOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [editTarget, setEditTarget] = useState<{ path: string; name: string; content: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ path: string; name: string } | null>(null);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['platform', 'file-manager', currentPath],
    queryFn: ({ signal }) => platformService.getFileManager(currentPath, signal),
  });

  const mkdirMutation = useMutation({
    mutationFn: () => http.post('/v1/platform/file-manager/mkdir', { path: currentPath, name: folderName.trim() }),
    onSuccess: () => {
      toast.success(t('platform.fileManager.folderCreated', 'Folder created'));
      setMkdirOpen(false);
      setFolderName('');
      void qc.invalidateQueries({ queryKey: ['platform', 'file-manager'] });
    },
    onError: (err) => handleApiError(err),
  });

  const viewMutation = useMutation({
    mutationFn: async (item: { path: string; name: string }) => {
      const res = await http.get<{ path: string; content: string }>('/v1/platform/file-manager/view', { path: item.path });
      return { path: item.path, name: item.name, content: res.content };
    },
    onSuccess: (res) => setEditTarget(res),
    onError: (err) => handleApiError(err),
  });

  const saveMutation = useMutation({
    mutationFn: () => http.post('/v1/platform/file-manager/save', { path: editTarget!.path, content: editTarget!.content }),
    onSuccess: () => {
      toast.success(t('platform.fileManager.fileSaved', 'File saved'));
      setEditTarget(null);
      void qc.invalidateQueries({ queryKey: ['platform', 'file-manager'] });
    },
    onError: (err) => handleApiError(err),
  });

  const deleteMutation = useMutation({
    mutationFn: (path: string) => http.delete('/v1/platform/file-manager', { path }),
    onSuccess: () => {
      toast.success(t('platform.fileManager.deleted', 'Deleted'));
      setDeleteTarget(null);
      void qc.invalidateQueries({ queryKey: ['platform', 'file-manager'] });
    },
    onError: (err) => handleApiError(err),
    onSettled: () => setDeleteTarget(null),
  });

  const downloadFile = async (path: string, name: string) => {
    try {
      const { blob, filename } = await http.download('/v1/platform/file-manager/download', { path });
      saveBlob(blob, filename ?? name);
    } catch (err) {
      handleApiError(err);
    }
  };

  if (isLoading) return <PageSkeleton variant="cards" rows={4} />;
  if (error || !data) {
    return (
      <EmptyState variant="error"
        title={t('platform.fileManager.loadFailed', 'Failed to load files')}
        description={t('platform.fileManager.loadFailedDesc', 'Could not retrieve file manager contents.')}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const breadcrumbs = currentPath ? currentPath.split('/').filter(Boolean) : [];

  const totalFolders = data.items.filter((i) => i.type === 'folder').length;
  const totalFiles = data.items.filter((i) => i.type === 'file').length;

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.fileManager.title', 'Platform File Manager')}
        subtitle={t('platform.fileManager.subtitle', 'Manage uploaded assets, logos, backups, and storage folders')}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('nav.platform-file-manager', 'File Manager') },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Switch checked={enableDelete} onCheckedChange={setEnableDelete} />
              {t('platform.fileManager.enableDelete', 'Enable Delete')}
            </label>
            <Button size="sm" variant="outline" onClick={() => setMkdirOpen(true)}>
              <FolderPlus className="mr-1.5 h-3.5 w-3.5" /> {t('platform.fileManager.newFolder', 'New Folder')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              {t('common.refresh', 'Refresh')}
            </Button>
          </div>
        }
      />

      {/* KPI Stats Ribbon */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border/60 py-3 text-sm">
        <p>
          <span className="font-semibold tabular-nums text-foreground">{data.items.length}</span>{' '}
          <span className="text-muted-foreground">{t('platform.fileManager.totalObjects', 'total objects')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-amber-500">{totalFolders}</span>{' '}
          <span className="text-muted-foreground">{t('platform.fileManager.directories', 'directories')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-blue-500">{totalFiles}</span>{' '}
          <span className="text-muted-foreground">{t('platform.fileManager.files', 'files')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-emerald-500">S3 / MinIO</span>{' '}
          <span className="text-muted-foreground">{t('platform.fileManager.storageBackend', 'storage backend')}</span>
        </p>
      </div>

      <Card className="border-border/60 bg-card shadow-xs">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-1.5 p-2 rounded-lg bg-muted/40 border border-border/40 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => setCurrentPath('')}
              className="hover:text-foreground font-mono font-semibold px-1.5 py-0.5 rounded hover:bg-background transition-colors text-primary"
            >
              {data.root || '/'}
            </button>
            {breadcrumbs.map((part, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                <button
                  type="button"
                  onClick={() => setCurrentPath(breadcrumbs.slice(0, i + 1).join('/'))}
                  className="hover:text-foreground font-mono px-1.5 py-0.5 rounded hover:bg-background transition-colors font-medium text-foreground"
                >
                  {part}
                </button>
              </span>
            ))}
          </div>

          <div className="divide-y divide-border/40">
            {data.items.length === 0 ? (
              <p className="py-12 text-center text-xs text-muted-foreground">{t('platform.fileManager.empty', 'This storage folder is currently empty.')}</p>
            ) : (
              data.items.map((item) => {
                const canView = item.type === 'file' && item.ext && VIEWABLE_EXTS.has(item.ext.toLowerCase());
                return (
                  <div
                    key={item.id}
                    className="flex w-full items-center justify-between py-3 px-3 hover:bg-muted/50 rounded-lg text-sm transition-colors group gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => item.type === 'folder' && setCurrentPath(item.path)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <div className="p-2 rounded-lg bg-muted/60 text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                        {item.type === 'folder' ? (
                          <Folder className="h-4 w-4 text-amber-500 fill-amber-500/20" />
                        ) : (
                          <File className="h-4 w-4 text-blue-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-foreground group-hover:text-primary transition-colors truncate">{item.name}</div>
                        {item.ext ? (
                          <div className="text-xs text-muted-foreground font-mono uppercase">{t('platform.fileManager.fileExt', '{ext} file', { ext: item.ext })}</div>
                        ) : null}
                      </div>
                    </button>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs text-muted-foreground hidden sm:block">
                        <div className="font-mono font-medium">{formatSize(item.size)}</div>
                        <div>{item.modifiedAt}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        {canView ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            title={t('common.viewEdit', 'View / Edit')}
                            onClick={() => viewMutation.mutate({ path: item.path, name: item.name })}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                        {item.type === 'file' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            title={t('common.download', 'Download')}
                            onClick={() => void downloadFile(item.path, item.name)}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                        {enableDelete ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                            title={t('common.delete', 'Delete')}
                            onClick={() => setDeleteTarget({ path: item.path, name: item.name })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={mkdirOpen} onOpenChange={setMkdirOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('platform.fileManager.newFolder', 'New Folder')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="fm-mkdir">{t('platform.fileManager.folderName', 'Folder name')}</Label>
            <Input id="fm-mkdir" value={folderName} onChange={(e) => setFolderName(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMkdirOpen(false)}>{t('common.cancel', 'Cancel')}</Button>
            <Button disabled={!folderName.trim() || mkdirMutation.isPending} onClick={() => mkdirMutation.mutate()}>
              {t('common.create', 'Create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">{editTarget?.name}</DialogTitle>
          </DialogHeader>
          <Textarea
            rows={16}
            className="font-mono text-xs"
            value={editTarget?.content ?? ''}
            onChange={(e) => setEditTarget((prev) => (prev ? { ...prev, content: e.target.value } : null))}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>{t('common.cancel', 'Cancel')}</Button>
            <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              <Save className="mr-1.5 h-3.5 w-3.5" /> {t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t('platform.fileManager.deleteTitle', 'Delete {name}?', { name: deleteTarget?.name ?? '' })}
        description={t('platform.fileManager.deleteDesc', 'This file or folder will be permanently deleted.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget.path); }}
      />
    </div>
  );
}
