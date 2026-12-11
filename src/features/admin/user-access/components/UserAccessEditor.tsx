'use client';

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { formatCount } from '@/lib/format';
import { useCan } from '@/lib/permissions';
import { useLocale } from '@/i18n/locale-context';
import {
  useAccessCatalog,
  useAccessUser,
  usePopOptions,
  useSaveUserAccess,
  useTemplates,
} from '../hooks/use-user-access';
import { catalogForPortal, overridesFor, portalOfRole, previewEffective } from '../lib/matrix';
import { accessErrorMessage, codeLabel, sourceLabel } from '../labels';
import { PermissionMatrix } from './PermissionMatrix';
import { LoadError } from './QueryStates';
import { SELECT_CLASS } from './fields';
import type {
  AccessTemplate,
  AccessUser,
  AccessUserDetail,
  CatalogPermission,
  ScopeType,
  UserAccessInput,
} from '../types';

interface EditorProps {
  user: AccessUser;
  portal: 'admin' | 'platform';
  canEdit: boolean;
  onClose: () => void;
}

export function UserAccessEditor({ user, portal, canEdit, onClose }: EditorProps) {
  const { t } = useLocale();
  const detail = useAccessUser(user.id);
  const templates = useTemplates();
  const catalog = useAccessCatalog();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onClose}>
          <ArrowLeft className="h-4 w-4" />
          {t('admin.userAccess.users.back', 'All users')}
        </Button>
        <div>
          <h2 className="text-base font-bold">{user.name}</h2>
          <p className="text-muted-foreground text-xs">{user.email}</p>
        </div>
      </div>
      {detail.isLoading || templates.isLoading || catalog.isLoading ? (
        <PageSkeleton variant="table" rows={5} />
      ) : !detail.data || !templates.data || !catalog.data ? (
        <LoadError
          error={detail.error ?? templates.error ?? catalog.error}
          onRetry={() => {
            void detail.refetch();
            void templates.refetch();
            void catalog.refetch();
          }}
        />
      ) : (
        <UserForm
          key={detail.dataUpdatedAt}
          detail={detail.data}
          templates={templates.data}
          catalog={catalog.data}
          portal={portal}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}

type ScopeChoice = ScopeType | 'auto';

function UserForm({
  detail,
  templates,
  catalog,
  portal,
  canEdit,
}: {
  detail: AccessUserDetail;
  templates: AccessTemplate[];
  catalog: CatalogPermission[];
  portal: 'admin' | 'platform';
  canEdit: boolean;
}) {
  const { t, locale } = useLocale();
  const can = useCan();
  const save = useSaveUserAccess(detail.id);
  const initialScope: ScopeChoice = detail.scopeAuto || !detail.scope ? 'auto' : detail.scope.type;
  const initialPop = detail.scope?.pop_id ?? null;

  const [roleId, setRoleId] = useState(detail.roleId);
  const [scope, setScope] = useState<ScopeChoice>(initialScope);
  const [popId, setPopId] = useState(initialPop);
  const [overrides, setOverrides] = useState({ grants: detail.grants, denies: detail.denies });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pops = usePopOptions(scope === 'pop_subtree');

  const userPortal = portalOfRole(detail.loginRole);
  const template = templates.find((r) => r.id === roleId)?.permissions ?? [];
  const roleChanged = roleId !== detail.roleId;
  const overridesChanged = String(overrides.grants) !== String(detail.grants) || String(overrides.denies) !== String(detail.denies);
  const scopeChanged = scope !== initialScope || (scope === 'pop_subtree' && popId !== initialPop);
  const dirty = roleChanged || overridesChanged || scopeChanged;

  const effective =
    roleChanged || overridesChanged
      ? previewEffective(catalog, template, overrides.grants, overrides.denies)
      : detail.effective;
  const selected = new Set(effective.map((e) => e.code));
  const lost = detail.effective.filter((e) => !selected.has(e.code)).length;
  const missingPop = scope === 'pop_subtree' && !popId;

  const doSave = async () => {
    const input: UserAccessInput = {};
    if (roleChanged) input.role_id = roleId;
    if (overridesChanged) Object.assign(input, overrides);
    if (scopeChanged) {
      input.scope = scope === 'auto' ? null : { type: scope, pop_id: scope === 'pop_subtree' ? popId : null };
    }
    try {
      await save.mutateAsync(input);
      toast.success(t('admin.userAccess.users.saved', 'Access saved'));
    } catch (error) {
      toast.error(accessErrorMessage(t, error));
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="user-template">{t('admin.userAccess.users.colTemplate', 'Template')}</Label>
          <select
            id="user-template"
            className={SELECT_CLASS}
            disabled={!canEdit}
            value={roleId ?? ''}
            onChange={(e) => setRoleId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">{t('admin.userAccess.users.noTemplate', 'No template')}</option>
            {templates.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="user-scope">{t('admin.userAccess.users.scope', 'Whose data')}</Label>
          <select
            id="user-scope"
            className={SELECT_CLASS}
            disabled={!canEdit}
            value={scope}
            onChange={(e) => setScope(e.target.value as ScopeChoice)}
          >
            <option value="auto">{t('admin.userAccess.scope.auto', "Automatic (follows the user's POP)")}</option>
            <option value="tenant">{t('admin.userAccess.scope.tenant', 'Whole ISP')}</option>
            {portal === 'admin' ? (
              <option value="pop_subtree">{t('admin.userAccess.scope.pop', 'A POP and the POPs under it')}</option>
            ) : null}
            <option value="self">{t('admin.userAccess.scope.self', 'Own records only')}</option>
          </select>
        </div>
        {scope === 'pop_subtree' ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="user-pop">{t('admin.userAccess.users.pop', 'POP')}</Label>
            <select
              id="user-pop"
              className={SELECT_CLASS}
              disabled={!canEdit || pops.isLoading}
              value={popId ?? ''}
              onChange={(e) => setPopId(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">
                {pops.isLoading
                  ? t('common.loading', 'Loading…')
                  : t('admin.userAccess.users.pickPop', 'Choose a POP')}
              </option>
              {pops.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {pops.isError ? (
              <p role="alert" className="text-destructive text-xs">
                {accessErrorMessage(t, pops.error)}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-bold">{t('admin.userAccess.users.permissions', 'Permissions and overrides')}</h3>
        <p className="text-muted-foreground text-xs">
          {t(
            'admin.userAccess.users.overrideHint',
            'Checking a box the template lacks grants it to this user; unchecking one the template has denies it.',
          )}
        </p>
        <PermissionMatrix
          catalog={catalogForPortal(catalog, userPortal, selected)}
          selected={selected}
          readOnly={!canEdit}
          canGrant={can as (code: string) => boolean}
          overrideOf={(code) =>
            overrides.denies.includes(code) ? 'deny' : overrides.grants.includes(code) ? 'grant' : null
          }
          onChange={(next) => setOverrides(overridesFor(catalog, template, next, overrides))}
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-bold">
          {t('admin.userAccess.users.effective', 'Effective permissions ({n})', { n: formatCount(effective.length) })}
        </h3>
        {effective.length === 0 ? (
          <EmptyState
            title={t('admin.userAccess.users.noEffective', 'This user can do nothing yet')}
            description={t('admin.userAccess.users.noEffectiveHint', 'Pick a template or check permissions above.')}
          />
        ) : (
          <ul className="border-border/60 divide-border/50 max-h-80 divide-y overflow-y-auto rounded-xl border">
            {effective.map((e) => (
              <li key={e.code} className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs">
                <span>{codeLabel(locale, catalog, e.code)}</span>
                <Badge variant={e.source === 'role' ? 'secondary' : 'outline'}>{sourceLabel(t, e.source)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canEdit ? (
        <div className="bg-background/95 border-border/60 sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 rounded-xl border p-3 backdrop-blur">
          <Button
            variant="outline"
            disabled={!overrides.grants.length && !overrides.denies.length}
            onClick={() => setOverrides({ grants: [], denies: [] })}
          >
            {t('admin.userAccess.users.reset', 'Remove all overrides')}
          </Button>
          <Button disabled={!dirty || missingPop || save.isPending} onClick={() => (lost > 0 ? setConfirmOpen(true) : void doSave())}>
            {save.isPending ? t('admin.userAccess.saving', 'Saving…') : t('admin.userAccess.save', 'Save changes')}
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        destructive
        title={t('admin.userAccess.users.removeTitle', 'Take permissions away?')}
        description={t('admin.userAccess.users.removeDesc', '{name} loses {n} permissions at once.', {
          name: detail.name,
          n: formatCount(lost),
        })}
        confirmLabel={t('admin.userAccess.save', 'Save changes')}
        onConfirm={() => {
          setConfirmOpen(false);
          void doSave();
        }}
      />
    </div>
  );
}
