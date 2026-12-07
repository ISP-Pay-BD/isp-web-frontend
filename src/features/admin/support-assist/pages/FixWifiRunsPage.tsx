'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { Eye, Sparkles } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import {
  severityTone,
  stepTone,
  verdictTone,
  type FixWifiRun,
  type Verdict,
} from '@/features/shared/support-assist/types';
import {
  helpedRate,
  useFixWifiRun,
  useFixWifiRuns,
  type RunFilters,
} from '../hooks/useFixWifiRuns';

const ALL = '__all';
const VERDICTS: Verdict[] = ['account', 'outage', 'provider', 'line_down', 'unstable', 'unknown', 'ok'];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border/70 bg-card rounded-xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function RunDialog({
  id,
  onClose,
  verdictLabel,
}: {
  id: number | null;
  onClose: () => void;
  verdictLabel: (v: Verdict) => string;
}) {
  const { t } = useLocale();
  const run = useFixWifiRun(id);
  const r = run.data;
  return (
    <Dialog open={id != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {t('supportAssist.admin.runTitle', 'Check #{id}', { id: String(id ?? '') })}
          </DialogTitle>
        </DialogHeader>
        {run.isLoading || !r ? (
          <p className="text-muted-foreground text-sm">{t('common.loading', 'Loading...')}</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" tone={verdictTone(r.verdict)}>
                {verdictLabel(r.verdict)}
              </Badge>
              <span className="text-muted-foreground">{r.customerName ?? `#${r.customerId}`}</span>
              <span className="text-muted-foreground font-mono text-xs">{when(r.createdAt)}</span>
            </div>
            <p className="leading-relaxed">
              {r.explanationSource === 'ai' ? (
                <Sparkles className="text-primary mr-1 inline h-3.5 w-3.5" aria-hidden />
              ) : null}
              {r.explanation}
            </p>
            <ul className="space-y-1">
              {r.steps.map((s) => (
                <li key={s.key} className="flex items-center gap-2 text-xs">
                  <Badge variant="outline" tone={stepTone(s.status)}>
                    {s.key}
                  </Badge>
                  {s.summary}
                </li>
              ))}
            </ul>
            {r.findings.length > 0 ? (
              <ul className="space-y-1.5">
                {r.findings.map((f) => (
                  <li key={f.code}>
                    <Badge variant="outline" tone={severityTone(f.severity)}>
                      {f.code}
                    </Badge>{' '}
                    <span className="font-medium">{f.title}</span>
                    <p className="text-muted-foreground text-xs">{f.detail}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <div>
              <p className="font-medium">
                {t('supportAssist.admin.actionsTaken', 'Actions taken')}
              </p>
              {r.actionsTaken.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                  {t('supportAssist.admin.noActions', 'None')}
                </p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {r.actionsTaken.map((a) => (
                    <li key={a.id} className="flex justify-between gap-2">
                      <span>
                        {a.action} · {a.status}
                        {a.ticketId ? ` · #${a.ticketId}` : ''}
                      </span>
                      <span className="text-muted-foreground font-mono">{when(a.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {r.feedbackComment ? (
              <p className="bg-muted/40 rounded-lg p-2 text-xs">“{r.feedbackComment}”</p>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FixWifiRunsPage() {
  const { t } = useLocale();
  const [filters, setFilters] = useState<RunFilters>({ verdict: '', helped: '' });
  const [openId, setOpenId] = useState<number | null>(null);
  const runs = useFixWifiRuns(filters);
  const stats = runs.data?.stats;

  const verdictLabel = (v: Verdict) =>
    ({
      account: t('supportAssist.fix.verdict.account', 'Account problem'),
      outage: t('supportAssist.fix.verdict.outage', 'Area outage'),
      provider: t('supportAssist.fix.verdict.provider', 'Problem on our side'),
      line_down: t('supportAssist.fix.verdict.line_down', 'Router offline'),
      unstable: t('supportAssist.fix.verdict.unstable', 'Unstable connection'),
      unknown: t('supportAssist.fix.verdict.unknown', 'Could not check the line'),
      ok: t('supportAssist.fix.verdict.ok', 'Line is healthy'),
    })[v] ?? v;

  const helpedLabel = (h: boolean | null) =>
    h == null
      ? t('supportAssist.admin.noAnswer', 'No answer')
      : h
        ? t('supportAssist.admin.helped', 'Helped')
        : t('supportAssist.admin.notHelped', 'Did not help');

  const columns = useMemo<LegacyColumnDef<FixWifiRun, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('supportAssist.admin.colWhen', 'When'),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {when(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'customerName',
        header: t('supportAssist.admin.colCustomer', 'Customer'),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="text-sm font-medium">
            {row.original.customerName ?? `#${row.original.customerId}`}
          </span>
        ),
      },
      {
        accessorKey: 'verdict',
        header: t('supportAssist.admin.colVerdict', 'Result'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={verdictTone(row.original.verdict)}>
            {verdictLabel(row.original.verdict)}
          </Badge>
        ),
      },
      {
        id: 'actionsTaken',
        header: t('supportAssist.admin.colActions', 'Actions'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.actionsTaken.map((a) => a.action).join(', ') || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'helped',
        header: t('supportAssist.admin.colHelped', 'Feedback'),
        cell: ({ row }) => (
          <Badge
            variant="outline"
            tone={
              row.original.helped == null ? 'neutral' : row.original.helped ? 'success' : 'danger'
            }
          >
            {helpedLabel(row.original.helped)}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('supportAssist.admin.view', 'View')}
              onClick={() => setOpenId(row.original.id)}
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const rate = stats ? helpedRate(stats.helpedYes, stats.helpedNo) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('supportAssist.admin.title', 'Fix my Wi-Fi checks')}
        subtitle={t(
          'supportAssist.admin.subtitle',
          'Every self-check a customer ran, what it found, which fixes they tried and whether it helped.',
        )}
        breadcrumb={[{ label: 'Dashboard', url: '/admin/dashboard' }, { label: 'Fix my Wi-Fi' }]}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={t('supportAssist.admin.stat30d', 'Checks (30 days)')}
          value={String(stats?.total30d ?? 0)}
        />
        <Stat
          label={t('supportAssist.admin.statHelped', 'Helped')}
          value={rate == null ? '—' : `${rate}%`}
        />
        <Stat
          label={t('supportAssist.admin.statTop', 'Most common result')}
          value={stats?.byVerdict[0] ? verdictLabel(stats.byVerdict[0].verdict) : '—'}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="fw-verdict">{t('supportAssist.admin.colVerdict', 'Result')}</Label>
          <Select
            value={filters.verdict || ALL}
            onValueChange={(x) =>
              setFilters((f) => ({ ...f, verdict: x && x !== ALL ? String(x) : '' }))
            }
            items={[
              { value: ALL, label: t('supportAssist.admin.all', 'All') },
              ...VERDICTS.map((v) => ({ value: v, label: verdictLabel(v) })),
            ]}
          >
            <SelectTrigger id="fw-verdict" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('supportAssist.admin.all', 'All')}</SelectItem>
              {VERDICTS.map((v) => (
                <SelectItem key={v} value={v}>
                  {verdictLabel(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fw-helped">{t('supportAssist.admin.colHelped', 'Feedback')}</Label>
          <Select
            value={filters.helped || ALL}
            onValueChange={(x) =>
              setFilters((f) => ({
                ...f,
                helped: x && x !== ALL ? (String(x) as RunFilters['helped']) : '',
              }))
            }
            items={[
              { value: ALL, label: t('supportAssist.admin.all', 'All') },
              { value: 'yes', label: helpedLabel(true) },
              { value: 'no', label: helpedLabel(false) },
              { value: 'none', label: helpedLabel(null) },
            ]}
          >
            <SelectTrigger id="fw-helped" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('supportAssist.admin.all', 'All')}</SelectItem>
              <SelectItem value="yes">{helpedLabel(true)}</SelectItem>
              <SelectItem value="no">{helpedLabel(false)}</SelectItem>
              <SelectItem value="none">{helpedLabel(null)}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {runs.isError ? (
        <EmptyState
          variant="error"
          title={t('supportAssist.admin.loadFailed', 'Could not load the checks')}
          description={runs.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => runs.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={runs.data?.items ?? []}
          isLoading={runs.isLoading}
          getRowId={(r) => String(r.id)}
          searchPlaceholder={t('supportAssist.admin.search', 'Search customer...')}
          emptyTitle={t('supportAssist.admin.empty', 'No checks yet')}
          emptyDescription={t(
            'supportAssist.admin.emptyDesc',
            'When customers press "Fix my Wi-Fi" their checks appear here.',
          )}
        />
      )}

      <RunDialog id={openId} onClose={() => setOpenId(null)} verdictLabel={verdictLabel} />
    </div>
  );
}
