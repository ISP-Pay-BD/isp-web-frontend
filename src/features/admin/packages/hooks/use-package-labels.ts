import { useMemo } from 'react';
import { useLocale } from '@/i18n/locale-context';
import type { IspPackage } from '../types';
import type { CycleLabelMap } from '../components/package-helpers';

/** Localised billing-cycle and status labels shared by the packages page parts. */
export function usePackageLabels() {
  const { t } = useLocale();
  const cycleLabel = useMemo<CycleLabelMap>(
    () => ({
      weekly: t('admin.packages.page.cycle.weekly', 'Weekly'),
      monthly: t('admin.packages.page.cycle.monthly', 'Monthly'),
      yearly: t('admin.packages.page.cycle.yearly', 'Yearly'),
    }),
    [t],
  );
  const statusLabel = (status: IspPackage['status']) => t(`status.${status}`, status);
  return { cycleLabel, statusLabel };
}
