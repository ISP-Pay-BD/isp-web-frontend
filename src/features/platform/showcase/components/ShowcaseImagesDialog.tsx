'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImagePlus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import type { ProductShowcaseItem, ShowcaseImageItem } from '@/features/platform/types';
import { useTranslations } from '@/i18n/locale-context';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function ShowcaseImagesDialog({
  section,
  onClose,
}: {
  section: ProductShowcaseItem | null;
  onClose: () => void;
}) {
  const t = useTranslations();
  const qc = useQueryClient();
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [ordered, setOrdered] = useState<ShowcaseImageItem[]>([]);
  const [dirtyOrder, setDirtyOrder] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShowcaseImageItem | null>(null);

  const imagesQuery = useQuery({
    queryKey: ['platform', 'showcase', section?.id, 'images'],
    queryFn: ({ signal }) => platformService.getShowcaseImages(section!.id, signal),
    enabled: Boolean(section),
  });

  useEffect(() => {
    if (imagesQuery.data) {
      setOrdered(imagesQuery.data);
      setDirtyOrder(false);
    }
  }, [imagesQuery.data]);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!section || !file) return;
      if (file.size > 2 * 1024 * 1024) {
        throw new Error(t('platform.showcase.images.maxSize', 'Image must be 2 MB or smaller'));
      }
      const content_base64 = await fileToBase64(file);
      return platformService.uploadShowcaseImage({
        showcase_item_id: Number(section.id),
        filename: file.name,
        content_type: file.type || 'image/png',
        content_base64,
        caption: caption.trim() || undefined,
        sort_order: ordered.length,
      });
    },
    onSuccess: () => {
      toast.success(t('platform.showcase.images.uploaded', 'Screenshot uploaded'));
      setFile(null);
      setCaption('');
      void qc.invalidateQueries({ queryKey: ['platform', 'showcase'] });
    },
    onError: (err) => handleApiError(err),
  });

  const reorderMutation = useMutation({
    mutationFn: () =>
      platformService.reorderShowcaseImages(
        Number(section!.id),
        ordered.map((img) => img.id),
      ),
    onSuccess: () => {
      toast.success(t('platform.showcase.images.reordered', 'Image order saved'));
      setDirtyOrder(false);
      void qc.invalidateQueries({ queryKey: ['platform', 'showcase'] });
    },
    onError: (err) => handleApiError(err),
  });

  const deleteMutation = useMutation({
    mutationFn: (imageId: number) => platformService.deleteShowcaseImage(imageId),
    onSuccess: () => {
      toast.success(t('platform.showcase.images.deleted', 'Screenshot deleted'));
      setDeleteTarget(null);
      void qc.invalidateQueries({ queryKey: ['platform', 'showcase'] });
    },
    onSettled: () => setDeleteTarget(null),
  });

  const move = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= ordered.length) return;
    const copy = [...ordered];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    setOrdered(copy);
    setDirtyOrder(true);
  };

  return (
    <Dialog open={Boolean(section)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {section
              ? t('platform.showcase.images.title', 'Screenshots — {name}', { name: section.name })
              : t('platform.showcase.images.titleFallback', 'Screenshots')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-border/60 p-3 space-y-3 bg-muted/20">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="sc-img-file">{t('platform.showcase.images.file', 'Image (PNG, JPG, GIF, WebP, max 2 MB)')}</Label>
                <Input
                  id="sc-img-file"
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sc-img-caption">{t('platform.showcase.images.caption', 'Caption (optional)')}</Label>
                <Input
                  id="sc-img-caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={t('platform.showcase.images.captionPlaceholder', 'e.g. Dashboard overview')}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={!file || uploadMutation.isPending}
                onClick={() => uploadMutation.mutate()}
              >
                <ImagePlus className="mr-1.5 h-3.5 w-3.5" />
                {uploadMutation.isPending
                  ? t('platform.showcase.images.uploading', 'Uploading…')
                  : t('platform.showcase.images.upload', 'Upload screenshot')}
              </Button>
            </div>
          </div>

          {imagesQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">{t('common.loading', 'Loading...')}</p>
          ) : ordered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {t('platform.showcase.images.empty', 'No screenshots uploaded for this section yet.')}
            </p>
          ) : (
            <div className="space-y-2">
              {ordered.map((img, idx) => (
                <div
                  key={img.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 p-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.caption ?? img.filename}
                      className="h-14 w-20 rounded object-cover border border-border/40 shrink-0 bg-muted"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{img.caption || img.filename}</div>
                      <div className="text-xs text-muted-foreground font-mono truncate">{img.filename}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      aria-label={t('platform.showcase.images.moveUp', 'Move up')}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      disabled={idx === ordered.length - 1}
                      onClick={() => move(idx, 1)}
                      aria-label={t('platform.showcase.images.moveDown', 'Move down')}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(img)}
                      aria-label={t('common.delete', 'Delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
              {dirtyOrder ? (
                <div className="flex justify-end pt-2">
                  <Button
                    size="sm"
                    disabled={reorderMutation.isPending}
                    onClick={() => reorderMutation.mutate()}
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {reorderMutation.isPending
                      ? t('platform.showcase.page.saving', 'Saving…')
                      : t('platform.showcase.images.saveOrder', 'Save order')}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
          title={t('platform.showcase.images.deleteTitle', 'Delete screenshot?')}
          description={t('platform.showcase.images.deleteDesc', 'This screenshot will be permanently removed.')}
          confirmLabel={t('common.delete', 'Delete')}
          destructive
          onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget.id); }}
        />
      </DialogContent>
    </Dialog>
  );
}
