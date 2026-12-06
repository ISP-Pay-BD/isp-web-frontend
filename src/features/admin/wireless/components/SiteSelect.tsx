'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslations } from '@/i18n/locale-context';
import { useWirelessSites } from '../hooks/useWireless';

const ALL = 'all';

/** Site filter used in page toolbars. `undefined` = every site. */
export function SiteSelect({
  value,
  onChange,
  allowAll = true,
  id,
}: {
  value: number | undefined;
  onChange: (siteId: number | undefined) => void;
  allowAll?: boolean;
  id?: string;
}) {
  const t = useTranslations();
  const sites = useWirelessSites();
  return (
    <Select
      value={value ? String(value) : ALL}
      onValueChange={(v) => onChange(v && v !== ALL ? Number(v) : undefined)}
    >
      <SelectTrigger
        id={id}
        className="h-9 w-[200px]"
        aria-label={t('admin.wireless.site', 'Site')}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allowAll ? (
          <SelectItem value={ALL}>{t('admin.wireless.allSites', 'All sites')}</SelectItem>
        ) : null}
        {(sites.data ?? []).map((s) => (
          <SelectItem key={s.id} value={String(s.id)}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
