'use client';

/** Recharts usage bars. Loaded through next/dynamic so recharts stays out of the first bundle. */
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '@/components/shared/charts/ChartTooltip';
import { useTranslations } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import type { UsageBucket } from '../types';

export function UsageChart({ data }: { data: UsageBucket[] }) {
  const t = useTranslations();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis
          dataKey="bucket"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
          dy={6}
        />
        <YAxis
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={64}
          tickFormatter={(v: number) => formatBytes(v)}
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <Tooltip
          content={<ChartTooltip formatter={(v: number) => formatBytes(v)} />}
          cursor={{ fill: 'rgba(247, 88, 3, 0.06)' }}
        />
        <Bar
          dataKey="outputBytes"
          stackId="t"
          name={t('admin.radius.usage.download', 'Download')}
          fill="var(--primary)"
          radius={[0, 0, 0, 0]}
          maxBarSize={36}
        />
        <Bar
          dataKey="inputBytes"
          stackId="t"
          name={t('admin.radius.usage.upload', 'Upload')}
          fill="#2E8BFF"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
