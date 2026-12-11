'use client';

import { useState } from 'react';
import { ArrowLeft, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCount } from '@/lib/format';
import { useCan } from '@/lib/permissions';
import { useLocale } from '@/i18n/locale-context';
import {
  useAccessCatalog,
  useCreateTemplate,
  useDeleteTemplate,
  useSaveTemplate,
  useTemplates,
} from '../hooks/use-user-access';
import { catalogForPortal } from '../lib/matrix';
import { accessErrorMessage, portalLabel } from '../labels';
import { PermissionMatrix } from './PermissionMatrix';
import { LoadError } from './QueryStates';
import { SELECT_CLASS } from './fields';
import type { AccessTemplate, CatalogPermission } from '../types';

interface RolesTabProps {
  /** Holds `Access.Manage` with a tenant-wide scope. */
  canEdit: boolean;
  /** Portals a new template can be made for. */
  portals: string[];
}

export function RolesTab({ canEdit, portals }: RolesTabProps) {
  const { t } = useLocale();
  const templates = useTemplates();
  const catalog = useAccessCatalog();
  const [openId, setOpenId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  if (templates.isLoading || catalog.isLoading) return <PageSkeleton variant="table" rows={5} />;
  if (!templates.data || !catalog.data) {
    return (
      <LoadError
        error={templates.error ?? catalog.error}
        onRetry={() => {
          void templates.refetch();
          void catalog.refetch();
        }}
      />
    );
  }

  const open = templates.data.find((r) => r.id === openId);
  if (open) {
    return (
      <TemplateEditor
        key={`${open.id}-${templates.dataUpdatedAt}`}
        template={open}
        catalog={catalog.data}
        canEdit={canEdit}
        onClose={() => setOpenId(null)}
      />
    );
  }

  const newButton = canEdit ? (
    <Button onClick={() => setCreating(true)}>
      <Plus className="h-4 w-4" />
      {t('admin.userAccess.roles.new', 'New template')}
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      {templates.data.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title={t('admin.userAccess.roles.empty', 'No templates yet')}
          description={t(
            'admin.userAccess.roles.emptyHint',
            'A template is a named set of permissions, such as "Bill Collector".',
          )}
        />
      ) : null}
      <div className="flex justify-end">{newButton}</div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {templates.data.map((r) => (
          <li key={r.id}>
            <Card className="border-border/60 bg-card hover:border-primary/40 h-full transition-colors duration-200 ease-out">
              <CardContent className="flex h-full flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold">{r.name}</h3>
                  {r.isSystem ? (
                    <Badge variant="secondary">{t('admin.userAccess.roles.system', 'System')}</Badge>
                  ) : null}
                </div>
                <p className="text-muted-foreground flex-1 text-xs">{r.description}</p>
                <p className="text-muted-foreground text-xs">
                  {portalLabel(t, r.portal)} ·{' '}
                  {t('admin.userAccess.roles.users', '{n} users', { n: formatCount(r.users) })} ·{' '}
                  {t('admin.userAccess.roles.perms', '{n} permissions', { n: formatCount(r.permissions.length) })}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenId(r.id)}
                  aria-label={
                    canEdit && r.editable
                      ? t('admin.userAccess.roles.editName', 'Edit {name}', { name: r.name })
                      : t('admin.userAccess.roles.viewName', 'View {name}', { name: r.name })
                  }
                >
                  {canEdit && r.editable
                    ? t('admin.userAccess.roles.edit', 'Edit')
                    : t('admin.userAccess.roles.view', 'View')}
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <CreateTemplateDialog
        open={creating}
        onOpenChange={setCreating}
        portals={portals}
        onCreated={(r) => setOpenId(r.id)}
      />
    </div>
  );
}

function CreateTemplateDialog({
  open,
  onOpenChange,
  portals,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  portals: string[];
  onCreated: (r: AccessTemplate) => void;
}) {
  const { t } = useLocale();
  const create = useCreateTemplate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [portal, setPortal] = useState(portals[0]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const role = await create.mutateAsync({ name: name.trim(), description: description.trim(), portal });
      toast.success(t('admin.userAccess.roles.created', 'Template created'));
      setName('');
      setDescription('');
      onOpenChange(false);
      onCreated(role);
    } catch (error) {
      toast.error(accessErrorMessage(t, error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.userAccess.roles.new', 'New template')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="template-name">{t('admin.userAccess.roles.name', 'Name')}</Label>
            <Input id="template-name" required maxLength={128} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="template-description">{t('admin.userAccess.roles.description', 'Description')}</Label>
            <Input id="template-description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="template-portal">{t('admin.userAccess.roles.portal', 'Used for')}</Label>
            <select id="template-portal" className={SELECT_CLASS} value={portal} onChange={(e) => setPortal(e.target.value)}>
              {portals.map((p) => (
                <option key={p} value={p}>
                  {portalLabel(t, p)}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={create.isPending || !name.trim()}>
            {create.isPending
              ? t('admin.userAccess.saving', 'Saving…')
              : t('admin.userAccess.roles.create', 'Create template')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TemplateEditor({
  template,
  catalog,
  canEdit,
  onClose,
}: {
  template: AccessTemplate;
  catalog: CatalogPermission[];
  canEdit: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const can = useCan();
  const save = useSaveTemplate();
  const remove = useDeleteTemplate();
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description);
  const [selected, setSelected] = useState(() => new Set(template.permissions));
  const [confirm, setConfirm] = useState<'save' | 'delete' | null>(null);

  const permsEditable = canEdit && template.editable;
  const detailsEditable = canEdit && !template.isSystem;
  const removed = template.permissions.filter((c) => !selected.has(c)).length;
  const permsDirty = removed > 0 || selected.size !== template.permissions.length;
  const detailsDirty = name !== template.name || description !== template.description;

  const doSave = async () => {
    try {
      await save.mutateAsync({
        id: template.id,
        details: detailsDirty ? { name: name.trim(), description: description.trim() } : undefined,
        permissions: permsDirty ? [...selected].sort() : undefined,
      });
      toast.success(t('admin.userAccess.roles.saved', 'Template saved'));
    } catch (error) {
      toast.error(accessErrorMessage(t, error));
    }
  };

  const doDelete = async () => {
    try {
      await remove.mutateAsync(template.id);
      toast.success(t('admin.userAccess.roles.deleted', 'Template deleted'));
      onClose();
    } catch (error) {
      toast.error(accessErrorMessage(t, error));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>
          <ArrowLeft className="h-4 w-4" />
          {t('admin.userAccess.roles.back', 'All templates')}
        </Button>
        <div className="flex gap-2">
          {canEdit && !template.isSystem ? (
            <Button
              variant="destructive"
              disabled={remove.isPending}
              // A template in use can only be refused by the server, so say why up front.
              onClick={() =>
                template.deletable
                  ? setConfirm('delete')
                  : toast.error(
                      t(
                        'admin.userAccess.error.roleInUse',
                        'This template is still assigned to users. Move them to another template first.',
                      ),
                    )
              }
            >
              <Trash2 className="h-4 w-4" />
              {t('admin.userAccess.roles.delete', 'Delete')}
            </Button>
          ) : null}
          {permsEditable || detailsEditable ? (
            <Button
              disabled={save.isPending || (!permsDirty && !detailsDirty) || !name.trim()}
              onClick={() => (removed > 0 && template.users > 0 ? setConfirm('save') : void doSave())}
            >
              {save.isPending
                ? t('admin.userAccess.saving', 'Saving…')
                : t('admin.userAccess.save', 'Save changes')}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-name">{t('admin.userAccess.roles.name', 'Name')}</Label>
          <Input id="edit-name" value={name} maxLength={128} disabled={!detailsEditable} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-description">{t('admin.userAccess.roles.description', 'Description')}</Label>
          <Input id="edit-description" value={description} disabled={!detailsEditable} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>

      <PermissionMatrix
        catalog={catalogForPortal(catalog, template.portal, selected)}
        selected={selected}
        onChange={setSelected}
        readOnly={!permsEditable}
        canGrant={can as (code: string) => boolean}
      />

      <ConfirmDialog
        open={confirm === 'save'}
        onOpenChange={(o) => !o && setConfirm(null)}
        destructive
        title={t('admin.userAccess.roles.removeTitle', 'Remove permissions?')}
        description={t('admin.userAccess.roles.removeDesc', '{n} users of "{name}" lose the removed permissions at once.', {
          n: formatCount(template.users),
          name: template.name,
        })}
        confirmLabel={t('admin.userAccess.save', 'Save changes')}
        onConfirm={() => {
          setConfirm(null);
          void doSave();
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(o) => !o && setConfirm(null)}
        destructive
        title={t('admin.userAccess.roles.deleteTitle', 'Delete template?')}
        description={t('admin.userAccess.roles.deleteDesc', '"{name}" is removed for good.', { name: template.name })}
        confirmLabel={t('admin.userAccess.roles.delete', 'Delete')}
        onConfirm={() => {
          setConfirm(null);
          void doDelete();
        }}
      />
    </div>
  );
}
