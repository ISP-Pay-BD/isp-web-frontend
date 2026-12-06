import { Film, Globe, Radio, Tv } from 'lucide-react';
import type { useTranslations } from '@/i18n/locale-context';
import type { Addon, AddonCategory } from '../../catalog.types';
import type { AddonFormValues } from '../../schemas/billing-ops.schema';

export type CategoryFilter = 'all' | AddonCategory;
export type StatusFilter = 'all' | 'active' | 'inactive';

export const CARD_PAGE_SIZE = 12;

export const categoryConfig: Record<
  AddonCategory,
  { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; border: string }
> = {
  ott: {
    icon: Film,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
  },
  iptv: { icon: Tv, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  static_ip: {
    icon: Globe,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
  },
  other: {
    icon: Radio,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
  },
};

export type Translate = ReturnType<typeof useTranslations>;

export const categoryLabel = (t: Translate, c: AddonCategory): string => {
  if (c === 'ott') return t('admin.ops.addons.catOtt', 'OTT Entertainment');
  if (c === 'iptv') return t('admin.ops.addons.catIptv', 'IPTV Channels / STB');
  if (c === 'static_ip') return t('admin.ops.addons.catStaticIp', 'Public Static IP');
  return t('admin.ops.addons.catOther', 'Hardware & Other');
};

export const billingLabel = (t: Translate, b: string): string =>
  b === 'one_time'
    ? t('admin.ops.addons.billingOneTime', 'One-time')
    : t('admin.ops.addons.billingMonthly', 'Monthly');

export const toForm = (a?: Addon | null): AddonFormValues => ({
  name: a?.name ?? '',
  category: a?.category ?? 'other',
  price: a ? String(a.price) : '',
  billing_type: a?.billingType ?? 'monthly',
  description: a?.description ?? '',
  active: a?.active ?? true,
});
