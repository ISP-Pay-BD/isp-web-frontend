'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Can, ConfirmDialog, EmptyState } from '@/components/shared';
import type { ApiError } from '@/lib/api/client';
import { useLocale } from '@/i18n/locale-context';
import {
  useCategoryMutation,
  useLedgerCategories,
  type LedgerCategory,
  type LedgerKind,
} from './api';
import { ledgerCopy } from './copy';
import { ledgerCategorySchema, type LedgerCategoryValues } from './schemas/ledger-category.schema';

interface ManageCategoriesDialogProps {
  kind: LedgerKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Backend field message for `name` when present, else the human message (e.g. 409 "in use"). */
function categoryError(e: ApiError): string {
  const d = e.details?.name;
  return (Array.isArray(d) ? d[0] : d) || e.message;
}

export function ManageCategoriesDialog({
  kind,
  open,
  onOpenChange,
}: ManageCategoriesDialogProps) {
  const { t, te } = useLocale();
  const copy = ledgerCopy(t, kind);
  const categories = useLedgerCategories(kind);
  const addForm = useForm<LedgerCategoryValues>({ resolver: zodResolver(ledgerCategorySchema), defaultValues: { name: '' } });
  const renameForm = useForm<LedgerCategoryValues>({ resolver: zodResolver(ledgerCategorySchema), defaultValues: { name: '' } });
  const newName = addForm.watch('name');
  const renameName = renameForm.watch('name');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<LedgerCategory | null>(null);
  const [error, setError] = useState('');
  const mutation = useCategoryMutation(kind, (e) => setError(categoryError(e)));

  const add = ({ name }: LedgerCategoryValues) => {
    setError('');
    mutation.mutate(
      { type: 'create', name },
      {
        onSuccess: () => {
          addForm.reset({ name: '' });
          toast.success(t('admin.accounting.ledger.categories.added', 'Category "{name}" added', { name }));
        },
      },
    );
  };

  const startEditing = (c: LedgerCategory) => {
    setError('');
    renameForm.reset({ name: c.name });
    setEditingId(c.id);
  };

  const rename = renameForm.handleSubmit(({ name }) => {
    if (!editingId) return;
    const id = editingId;
    setError('');
    mutation.mutate(
      { type: 'rename', id, name },
      {
        onSuccess: () => {
          setEditingId(null);
          toast.success(t('admin.accounting.ledger.categories.renamed', 'Category renamed'));
        },
      },
    );
  });

  const remove = () => {
    if (!toDelete) return;
    const target = toDelete;
    setToDelete(null);
    setError('');
    mutation.mutate(
      { type: 'delete', id: target.id },
      {
        onSuccess: () =>
          toast.success(t('admin.accounting.ledger.categories.deleted', 'Category "{name}" deleted', { name: target.name })),
      },
    );
  };

  const list = categories.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.categoriesTitle}</DialogTitle>
          <DialogDescription>{copy.categoriesDesc}</DialogDescription>
        </DialogHeader>

        <Can menu="accounting" action="create">
          <form onSubmit={addForm.handleSubmit(add)} noValidate className="space-y-1">
            <div className="flex items-center gap-2">
              <Input
                placeholder={t('admin.accounting.ledger.categories.newName', 'New category name')}
                aria-label={t('admin.accounting.ledger.categories.newName', 'New category name')}
                aria-invalid={Boolean(addForm.formState.errors.name) || undefined}
                {...addForm.register('name')}
                className="h-9 text-xs"
              />
              <Button
                type="submit"
                size="sm"
                className="h-9 gap-1.5 text-xs"
                disabled={!newName.trim() || mutation.isPending}
              >
                <Plus className="h-3.5 w-3.5" />
                {t('admin.accounting.ledger.categories.add', 'Add')}
              </Button>
            </div>
            {addForm.formState.errors.name?.message ? (
              <p className="text-xs text-destructive">{te(addForm.formState.errors.name.message)}</p>
            ) : null}
          </form>
        </Can>

        {error && <p className="text-destructive text-xs">{error}</p>}

        <div className="border-border/60 divide-border/40 max-h-80 divide-y overflow-y-auto rounded-lg border">
          {categories.isPending ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-7 w-full" />
              ))}
            </div>
          ) : categories.isError ? (
            <EmptyState variant="error"
              className="border-0 py-8"
              title={t('admin.accounting.ledger.categories.loadFailed', 'Could not load categories')}
              description={categories.error.message}
              actionLabel={t('common.retry', 'Retry')}
              onAction={() => categories.refetch()}
            />
          ) : list.length === 0 ? (
            <p className="text-muted-foreground p-4 text-center text-xs">
              {t('admin.accounting.ledger.categories.empty', 'No categories yet. Add the first one above.')}
            </p>
          ) : (
            list.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 px-3 py-2">
                {editingId === c.id ? (
                  <>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Input
                        autoFocus
                        aria-label={t('admin.accounting.ledger.categories.name', 'Category name')}
                        aria-invalid={Boolean(renameForm.formState.errors.name) || undefined}
                        {...renameForm.register('name')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void rename();
                          }
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="h-8 text-xs"
                      />
                      {renameForm.formState.errors.name?.message ? (
                        <p className="text-xs text-destructive">{te(renameForm.formState.errors.name.message)}</p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-emerald-400"
                        aria-label={t('admin.accounting.ledger.categories.saveName', 'Save name')}
                        disabled={!renameName.trim() || mutation.isPending}
                        onClick={() => void rename()}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={t('common.cancel', 'Cancel')}
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-foreground truncate text-xs font-medium">{c.name}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      <Can menu="accounting" action="update">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-foreground h-7 w-7"
                          aria-label={t('admin.accounting.ledger.categories.rename', 'Rename {name}', { name: c.name })}
                          onClick={() => startEditing(c)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </Can>
                      <Can menu="accounting" action="delete">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:bg-destructive/10 h-7 w-7"
                          aria-label={t('admin.accounting.ledger.categories.delete', 'Delete {name}', { name: c.name })}
                          disabled={mutation.isPending}
                          onClick={() => setToDelete(c)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </Can>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>

        {/* Nested so the confirmation stacks on top of this dialog. */}
        <ConfirmDialog
          open={!!toDelete}
          onOpenChange={(o) => !o && setToDelete(null)}
          title={t('admin.accounting.ledger.categories.deleteTitle', 'Delete category')}
          description={t(
            'admin.accounting.ledger.categories.deleteDesc',
            'Delete "{name}"? Categories that are used by entries cannot be deleted.',
            { name: toDelete?.name ?? '' },
          )}
          confirmLabel={t('admin.accounting.ledger.delete', 'Delete')}
          destructive
          onConfirm={remove}
        />
      </DialogContent>
    </Dialog>
  );
}
