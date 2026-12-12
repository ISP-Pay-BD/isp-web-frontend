'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import type { ShowcaseIntegrationItem } from '@/features/platform/types';
import { useTranslations } from '@/i18n/locale-context';

export function ShowcaseIntegrationsTab() {
  const t = useTranslations();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShowcaseIntegrationItem | null>(null);
  const [deleting, setDeleting] = useState<ShowcaseIntegrationItem | null>(null);

  const [name, setName] = useState('');
  const [tier, setTier] = useState<'core' | 'also'>('core');
  const [description, setDescription] = useState('');
  const [iconClass, setIconClass] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [active, setActive] = useState(true);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['platform', 'showcase-integrations'],
    queryFn: ({ signal }) => platformService.getShowcaseIntegrations(signal),
  });

  useEffect(() => {
    if (!dialogOpen) return;
    if (editing) {
      setName(editing.name);
      setTier(editing.tier);
      setDescription(editing.description);
      setIconClass(editing.iconClass);
      setSortOrder(String(editing.sortOrder));
      setActive(editing.status === 'active');
      setLogoFile(null);
    } else {
      setName('');
      setTier('core');
      setDescription('');
      setIconClass('');
      setSortOrder('0');
      setActive(true);
      setLogoFile(null);
    }
  }, [dialogOpen, editing]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('tier', tier);
      fd.append('description', description.trim());
      fd.append('icon_class', iconClass.trim());
      fd.append('sort_order', sortOrder || '0');
      fd.append('status', active ? 'active' : 'inactive');
      if (logoFile) fd.append('logo', logoFile);
      return editing
        ? platformService.updateShowcaseIntegration(editing.id, fd)
        : platformService.createShowcaseIntegration(fd);
    },
    onSuccess: () => {
      toast.success(
        editing
          ? t('platform.showcase.integrations.updated', 'Integration updated')
          : t('platform.showcase.integrations.created', 'Integration created'),
      );
      setDialogOpen(false);
      void qc.invalidateQueries({ queryKey: ['platform', 'showcase-integrations'] });
    },
    onError: (err) => handleApiError(err),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => platformService.deleteShowcaseIntegration(id),
    onSuccess: () => {
      toast.success(t('platform.showcase.integrations.deleted', 'Integration deleted'));
      setDeleting(null);
      void qc.invalidateQueries({ queryKey: ['platform', 'showcase-integrations'] });
    },
    onSettled: () => setDeleting(null),
  });

  const items = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" /> {t('platform.showcase.integrations.new', 'New integration')}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading', 'Loading...')}</p>
      ) : items.length === 0 ? (
        <EmptyState
          title={t('platform.showcase.integrations.empty', 'No integrations yet')}
          description={t('platform.showcase.integrations.emptyHint', 'Add Core Rail or Also Connects integrations shown on the landing page.')}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="border-border/60">
              <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {item.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.logoUrl}
                          alt={item.name}
                          className="h-9 w-9 rounded object-contain border border-border/40 p-1 bg-muted/30"
                        />
                      ) : null}
                      <div>
                        <h3 className="font-semibold text-sm">{item.name}</h3>
                        <Badge variant="outline" className="text-xs mt-0.5">
                          {item.tier === 'core'
                            ? t('platform.showcase.integrations.tierCore', 'Core Rail')
                            : t('platform.showcase.integrations.tierAlso', 'Also connects')}
                        </Badge>
                      </div>
                    </div>
                    <Badge variant={item.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                      {t(`status.${item.status}`, item.status)}
                    </Badge>
                  </div>
                  {item.description ? (
                    <p className="text-xs text-muted-foreground line-clamp-3">{item.description}</p>
                  ) : null}
                </div>
                <div className="flex items-center justify-between border-t border-border/40 pt-2 text-xs text-muted-foreground">
                  <span className="font-mono">#{item.sortOrder}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2"
                      onClick={() => {
                        setEditing(item);
                        setDialogOpen(true);
                      }}
                      aria-label={t('common.edit', 'Edit')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-destructive hover:text-destructive"
                      onClick={() => setDeleting(item)}
                      aria-label={t('common.delete', 'Delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t('platform.showcase.integrations.editTitle', 'Edit {name}', { name: editing.name })
                : t('platform.showcase.integrations.newTitle', 'New integration')}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="int-name">{t('platform.showcase.integrations.name', 'Name (2–150 chars) *')}</Label>
              <Input id="int-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="int-tier">{t('platform.showcase.integrations.tier', 'Type *')}</Label>
              <select
                id="int-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value === 'also' ? 'also' : 'core')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="core">{t('platform.showcase.integrations.tierCore', 'Core Rail')}</option>
                <option value="also">{t('platform.showcase.integrations.tierAlso', 'Also connects')}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="int-sort">{t('platform.showcase.page.sortOrder', 'Sort order')}</Label>
              <Input id="int-sort" type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="int-desc">{t('platform.showcase.integrations.description', 'Description (max 1000)')}</Label>
              <Textarea id="int-desc" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="int-logo">{t('platform.showcase.integrations.logo', 'Logo image')}</Label>
              <Input
                id="int-logo"
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="int-icon">{t('platform.showcase.integrations.iconClass', 'Icon class (fallback)')}</Label>
              <Input id="int-icon" maxLength={100} value={iconClass} onChange={(e) => setIconClass(e.target.value)} placeholder="fa-solid fa-plug" />
            </div>
            {editing ? (
              <div className="flex items-center justify-between rounded-lg border border-border/40 p-3 sm:col-span-2">
                <span className="text-sm">{t('status.active', 'Active')}</span>
                <Switch checked={active} onCheckedChange={setActive} />
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button disabled={saveMutation.isPending || name.trim().length < 2} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? t('platform.showcase.page.saving', 'Saving…') : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? t('platform.showcase.integrations.deleteNamed', 'Delete {name}?', { name: deleting.name }) : t('common.delete', 'Delete')}
        description={t('platform.showcase.integrations.deleteDesc', 'This integration will be permanently deleted.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id); }}
      />
    </div>
  );
}
