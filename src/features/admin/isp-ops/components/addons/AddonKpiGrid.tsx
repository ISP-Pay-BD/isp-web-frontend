'use client';

import { CheckCircle2, DollarSign, Film, Globe, Layers, Tv } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import { formatBdtWithSymbol } from '@/lib/format';
import type { useAddons } from '../../hooks/use-catalog';

type AddonStats = NonNullable<NonNullable<ReturnType<typeof useAddons>['data']>['summary']>;

const toneClass: Record<string, string> = {
  purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

export function AddonKpiGrid({ stats }: { stats: AddonStats }) {
  const t = useTranslations();
  const kpis: {
    label: string;
    value: React.ReactNode;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
  }[] = [
    {
      label: t('admin.ops.addons.kpiTotal', 'Total Add-ons'),
      value: stats.total,
      icon: Layers,
      tone: 'purple',
    },
    {
      label: t('status.active', 'Active'),
      value: stats.active,
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      label: t('admin.ops.addons.kpiOtt', 'OTT Passes'),
      value: stats.byCategory.ott,
      icon: Film,
      tone: 'purple',
    },
    {
      label: t('admin.ops.addons.kpiIptv', 'IPTV / STB'),
      value: stats.byCategory.iptv,
      icon: Tv,
      tone: 'blue',
    },
    {
      label: t('admin.ops.addons.kpiStaticIp', 'Static IPs'),
      value: stats.byCategory.static_ip,
      icon: Globe,
      tone: 'emerald',
    },
    {
      label: t('admin.ops.addons.kpiAvgPrice', 'Avg. Price'),
      value: `${formatBdtWithSymbol(Math.round(stats.avgPrice))}`,
      icon: DollarSign,
      tone: 'amber',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {kpis.map((k) => (
        <Card
          key={k.label}
          className="border-border/70 bg-card/60 relative overflow-hidden border shadow-sm backdrop-blur-md"
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                {k.label}
              </span>
              <div className={cn('rounded-lg border p-2', toneClass[k.tone])}>
                <k.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="text-foreground mt-2 font-mono text-2xl font-black">{k.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
