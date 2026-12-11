import type { useLocale } from '@/i18n/locale-context';
import { ApiError } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/utils/error-handler';
import type { AccessScope, CatalogPermission, PermissionSource } from './types';
import type { MatrixModule } from './lib/matrix';

export type Translate = ReturnType<typeof useLocale>['t'];
type Locale = ReturnType<typeof useLocale>['locale'];

export const moduleLabel = (locale: Locale, m: MatrixModule) => (locale === 'bn' ? m.labelBn : m.labelEn);
export const actionLabel = (locale: Locale, p: CatalogPermission) => (locale === 'bn' ? p.labelBn : p.labelEn);

/** "Customers: Delete" for lists that only have the code. */
export function codeLabel(locale: Locale, catalog: CatalogPermission[], code: string): string {
  const p = catalog.find((c) => c.code === code);
  if (!p) return code;
  return `${locale === 'bn' ? p.moduleLabelBn : p.moduleLabelEn}: ${actionLabel(locale, p)}`;
}

export const groupLabel = (t: Translate, group: string) =>
  t(`admin.userAccess.group.${group.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, group);

export function portalLabel(t: Translate, portal: string): string {
  switch (portal) {
    case 'platform':
      return t('admin.userAccess.portal.platform', 'Platform');
    case 'admin':
      return t('admin.userAccess.portal.admin', 'Admin');
    case 'reseller':
      return t('admin.userAccess.portal.reseller', 'Reseller / POP');
    case 'employee':
      return t('admin.userAccess.portal.employee', 'Employee');
    case 'customer':
      return t('admin.userAccess.portal.customer', 'Customer');
    default:
      return portal;
  }
}

/** The server's two refusals get a plain explanation; anything else keeps its own message. */
export function accessErrorMessage(t: Translate, error: unknown): string {
  const code = error instanceof ApiError ? error.code : '';
  if (code === 'LAST_ACCESS_MANAGER') {
    return t(
      'admin.userAccess.error.lastManager',
      'At least one user must keep "Access: Manage". Give it to someone else first.',
    );
  }
  if (code === 'ROLE_IN_USE') {
    return t(
      'admin.userAccess.error.roleInUse',
      'This template is still assigned to users. Move them to another template first.',
    );
  }
  return errorMessage(error);
}

export function scopeLabel(t: Translate, scope: AccessScope | null): string {
  switch (scope?.type) {
    case 'tenant':
      return t('admin.userAccess.scope.tenant', 'Whole ISP');
    case 'pop_subtree':
      return scope.pop_id
        ? t('admin.userAccess.scope.popId', 'POP #{id} and below', { id: scope.pop_id })
        : t('admin.userAccess.scope.noPop', 'No POP set');
    case 'self':
      return t('admin.userAccess.scope.self', 'Own records only');
    default:
      return t('admin.userAccess.scope.none', 'Not set');
  }
}

export function sourceLabel(t: Translate, source: PermissionSource): string {
  switch (source) {
    case 'role':
      return t('admin.userAccess.source.role', 'Template');
    case 'grant':
      return t('admin.userAccess.source.grant', 'Granted');
    default:
      return t('admin.userAccess.source.dependency', 'Required by another');
  }
}

export function auditActionLabel(t: Translate, action: string): string {
  switch (action) {
    case 'user.access':
      return t('admin.userAccess.audit.userAccess', 'Changed a user’s access');
    case 'role.create':
      return t('admin.userAccess.audit.roleCreate', 'Created a template');
    case 'role.update':
      return t('admin.userAccess.audit.roleUpdate', 'Renamed a template');
    case 'role.permissions':
      return t('admin.userAccess.audit.rolePermissions', 'Changed template permissions');
    case 'role.delete':
      return t('admin.userAccess.audit.roleDelete', 'Deleted a template');
    case 'role.legacy_default':
      return t('admin.userAccess.audit.roleDefault', 'Changed role defaults');
    default:
      return action;
  }
}
