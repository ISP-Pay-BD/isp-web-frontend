'use client';

import { Label } from '@/components/ui/label';
import { useTranslations } from '@/i18n/locale-context';
import { useTemplates } from '../hooks/use-user-access';
import { SELECT_CLASS } from './fields';

/** Optional template of a new login. Left empty, the account can do nothing yet. Needs `Access.Manage`. */
export function TemplateSelect({
  portal,
  value,
  onChange,
}: {
  portal: string;
  value: string;
  onChange: (roleId: string) => void;
}) {
  const t = useTranslations();
  const templates = useTemplates();

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="access-template">{t('admin.userAccess.assign.label', 'Permission template')}</Label>
      <select id="access-template" className={SELECT_CLASS} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('admin.userAccess.assign.none', 'None: no permissions yet')}</option>
        {templates.data
          ?.filter((r) => r.portal === portal)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
      </select>
      {templates.isError ? (
        <p role="alert" className="text-destructive text-xs">
          {t('admin.userAccess.assign.failed', 'Could not load the templates')}
        </p>
      ) : null}
    </div>
  );
}
