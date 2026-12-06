'use client';

/** Recharts download/upload area chart. Load through next/dynamic so recharts stays out of the first bundle. */
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '@/components/shared/charts/ChartTooltip';
import { useTranslations } from '@/i18n/locale-context';
import { formatBytes } from '@/features/admin/hotspot/utils';
import type { ChartPoint } from '../utils';

export function UsageAreaChart({ data }: { data: ChartPoint[] }) {
  const t = useTranslations();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis
          dataKey="time"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
          dy={6}
        />
        <YAxis
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={64}
          tickFormatter={(v: number) => formatBytes(v)}
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <Tooltip content={<ChartTooltip formatter={(v: number) => formatBytes(v)} />} />
        <Area
          type="monotone"
          dataKey="download"
          name={t('admin.networkWatch.usage.download', 'Download')}
          stroke="var(--primary)"
          fill="var(--primary)"
          fillOpacity={0.18}
          strokeWidth={2}
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="upload"
          name={t('admin.networkWatch.usage.upload', 'Upload')}
          stroke="#2E8BFF"
          fill="#2E8BFF"
          fillOpacity={0.12}
          strokeWidth={2}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
