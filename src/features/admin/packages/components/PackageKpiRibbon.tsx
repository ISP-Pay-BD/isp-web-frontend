'use client';

import { CheckCircle2, Users, TrendingUp, Layers } from 'lucide-react';
import type { usePackageSummary } from '../hooks/use-packages';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatCount } from '@/lib/format';
import { useLocale } from '@/i18n/locale-context';

type PackageSummary = ReturnType<typeof usePackageSummary>['data'];

interface PackageKpiRibbonProps {
  summary: PackageSummary;
  kpi: (n: number | undefined) => number | string;
}

/** KPI ribbon (backend summary over every package). */
export function PackageKpiRibbon({ summary, kpi }: PackageKpiRibbonProps) {
  const { t } = useLocale();
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {(
        [
          {
            label: t('nav.packages', 'Packages'),
            value: kpi(summary?.total),
            sub: t(
              'admin.packages.page.kpiActiveInactive',
              '{active} active · {inactive} inactive',
              { active: kpi(summary?.active), inactive: kpi(summary?.inactive) },
            ),
            icon: Layers,
            tone: 'bg-primary/10 text-primary',
          },
          {
            label: t('admin.packages.page.kpiActive', 'Active Packages'),
            value: kpi(summary?.active),
            sub: t('admin.packages.page.kpiActiveHint', 'Available for new customers'),
            icon: CheckCircle2,
            tone: 'bg-emerald-500/10 text-emerald-400',
          },
          {
            label: t('admin.packages.page.subscribers', 'Subscribers'),
            value: summary ? formatCount(summary.subscribers) : '…',
            sub: t('admin.packages.page.kpiSubscribersHint', 'Customers on these packages'),
            icon: Users,
            tone: 'bg-purple-500/10 text-purple-400',
          },
          {
            label: t('admin.packages.page.kpiAvgPrice', 'Average Price'),
            value: summary ? <CurrencyDisplay amount={summary.avgPrice} /> : '…',
            sub: t('admin.packages.page.kpiAvgPriceHint', 'Mean base price across packages'),
            icon: TrendingUp,
            tone: 'bg-blue-500/10 text-blue-400',
          },
        ] as const
      ).map((k) => (
        <Card
          key={k.label}
          className="border-border/70 bg-card/60 relative overflow-hidden border shadow-sm backdrop-blur-md"
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                {k.label}
              </span>
              <div className={cn('rounded-lg p-2', k.tone)}>
                <k.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="text-foreground mt-2 font-mono text-2xl font-black tracking-tight">
              {k.value}
            </div>
            <div className="text-muted-foreground mt-2 text-xs">{k.sub}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
