'use client';

import { Can, useCan } from '@/lib/permissions';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  CircleX,
  Loader2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { CustomerPageShell } from '@/features/customer/shared';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import {
  STEP_ORDER,
  severityTone,
  stepTone,
  takenAction,
  verdictTone,
  type ActionResult,
  type DiagStep,
  type FixAction,
  type FixWifiRun,
  type StepStatus,
} from '@/features/shared/support-assist/types';
import { useMyRuns, useRunAction, useRunFeedback, useStartRun } from '../hooks/use-support-assist';

/** While the check runs, steps light up one by one. */
function useProgress(running: boolean) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!running) return;
    setShown(0);
    const id = setInterval(() => setShown((n) => Math.min(n + 1, STEP_ORDER.length - 1)), 700);
    return () => clearInterval(id);
  }, [running]);
  return shown;
}

function StepIcon({ status }: { status: StepStatus | 'running' | 'waiting' }) {
  if (status === 'running')
    return <Loader2 className="text-primary h-4 w-4 animate-spin" aria-hidden />;
  if (status === 'waiting' || status === 'skip')
    return <CircleDashed className="text-muted-foreground h-4 w-4" aria-hidden />;
  if (status === 'ok') return <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />;
  if (status === 'warn') return <CircleAlert className="h-4 w-4 text-amber-600" aria-hidden />;
  return <CircleX className="text-destructive h-4 w-4" aria-hidden />;
}

export function CustomerFixWifiPage() {
  const canUse = useCan()('Portal.FixWifi.Use');
  const { t, locale } = useLocale();
  const runs = useMyRuns();
  const start = useStartRun();
  const [run, setRun] = useState<FixWifiRun | null>(null);
  const action = useRunAction(run?.id ?? null);
  const feedback = useRunFeedback(run?.id ?? null);
  const [busyAction, setBusyAction] = useState<FixAction | null>(null);
  const [lastResult, setLastResult] = useState<ActionResult | null>(null);
  const [comment, setComment] = useState('');
  const progress = useProgress(start.isPending);

  const stepLabel: Record<DiagStep['key'], string> = {
    account: t('supportAssist.fix.step.account', 'Account and bill'),
    area: t('supportAssist.fix.step.area', 'Problems in your area'),
    router: t('supportAssist.fix.step.router', 'Our network equipment'),
    connection: t('supportAssist.fix.step.connection', 'Your connection'),
    traffic: t('supportAssist.fix.step.traffic', 'Data usage'),
    wifi: t('supportAssist.fix.step.wifi', 'Your Wi-Fi router'),
  };
  const actionLabel: Record<FixAction, string> = {
    pppoe_reconnect: t('supportAssist.fix.action.pppoe_reconnect', 'Reconnect'),
    router_reboot: t('supportAssist.fix.action.router_reboot', 'Restart router'),
    flush_dns: t('supportAssist.fix.action.flush_dns', 'Clear DNS'),
    pay_bill: t('supportAssist.fix.action.pay_bill', 'Pay bill'),
    open_ticket: t('supportAssist.fix.action.open_ticket', 'Get help from support'),
  };
  const verdictLabel: Record<FixWifiRun['verdict'], string> = {
    account: t('supportAssist.fix.verdict.account', 'Account problem'),
    outage: t('supportAssist.fix.verdict.outage', 'Area outage'),
    provider: t('supportAssist.fix.verdict.provider', 'Problem on our side'),
    line_down: t('supportAssist.fix.verdict.line_down', 'Router offline'),
    unstable: t('supportAssist.fix.verdict.unstable', 'Unstable connection'),
    unknown: t('supportAssist.fix.verdict.unknown', 'Could not check the line'),
    ok: t('supportAssist.fix.verdict.ok', 'Line is healthy'),
  };

  const check = () => {
    setLastResult(null);
    setComment('');
    start.mutate(locale, {
      onSuccess: (r) => setRun(r),
      onError: (err) => handleApiError(err),
    });
  };

  const doAction = (a: FixAction, href: string | null) => {
    if (!run) return;
    setBusyAction(a);
    action.mutate(a, {
      onSuccess: (res) => {
        setLastResult(res);
        setRun((r) =>
          r
            ? {
                ...r,
                actionsTaken: [
                  ...r.actionsTaken,
                  {
                    id: Date.now(),
                    action: a,
                    status: res.status,
                    message: res.message,
                    ticketId: res.ticketId,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : r,
        );
        if (res.status === 'link' && (res.href ?? href))
          window.location.assign(res.href ?? href ?? '/');
        if (a === 'open_ticket' && res.ticketId)
          toast.success(
            t('supportAssist.fix.ticketOpened', 'Ticket #{id} opened', {
              id: String(res.ticketId),
            }),
          );
      },
      onError: (err) => handleApiError(err),
      onSettled: () => setBusyAction(null),
    });
  };

  const sendFeedback = (helped: boolean) =>
    feedback.mutate(
      { helped, comment },
      {
        onSuccess: (r) => {
          setRun(r);
          toast.success(t('supportAssist.fix.thanks', 'Thanks for telling us'));
        },
        onError: (err) => handleApiError(err),
      },
    );

  const stepStatus = (key: DiagStep['key'], i: number): StepStatus | 'running' | 'waiting' => {
    if (start.isPending) return i < progress ? 'ok' : i === progress ? 'running' : 'waiting';
    return run?.steps.find((s) => s.key === key)?.status ?? 'waiting';
  };

  const title = t('supportAssist.fix.title', 'Fix my Wi-Fi');
  const recent = (runs.data ?? []).filter((r) => r.id !== run?.id).slice(0, 5);

  return (
    <CustomerPageShell
      title={title}
      subtitle={t(
        'supportAssist.fix.subtitle',
        'One tap checks your account, your line and our network, then tells you what is wrong and how to fix it.',
      )}
      breadcrumbs={[
        { label: t('customer.nav.home', 'Customer'), href: '/customer/dashboard' },
        { label: title },
      ]}
    >
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {t('supportAssist.fix.checkTitle', 'Connection check')}
            </CardTitle>
            <CardDescription className="text-xs">
              {t(
                'supportAssist.fix.checkDesc',
                'Takes a few seconds. Nothing changes until you press a fix.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Can code="Portal.FixWifi.Use">
              <Button
                className="h-11 w-full gap-2 font-semibold"
                onClick={check}
                disabled={start.isPending}
              >
                {start.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                {start.isPending
                  ? t('supportAssist.fix.checking', 'Checking…')
                  : run
                    ? t('supportAssist.fix.again', 'Check again')
                    : t('supportAssist.fix.start', 'Check my connection')}
              </Button>
            </Can>
            <ol className="space-y-2" aria-label={t('supportAssist.fix.steps', 'Check steps')}>
              {STEP_ORDER.map((key, i) => {
                const st = stepStatus(key, i);
                const summary = !start.isPending
                  ? run?.steps.find((s) => s.key === key)?.summary
                  : undefined;
                return (
                  <li key={key} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5">
                      <StepIcon status={st} />
                    </span>
                    <span className="min-w-0">
                      <span className="font-medium">{stepLabel[key]}</span>
                      {summary ? (
                        <span className="text-muted-foreground block text-xs">{summary}</span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-3">
          {run && !start.isPending ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" tone={verdictTone(run.verdict)}>
                    {verdictLabel[run.verdict]}
                  </Badge>
                  {run.explanationSource === 'ai' ? (
                    <Badge variant="outline" tone="info">
                      <Sparkles className="mr-1 h-3 w-3" aria-hidden />
                      {t('supportAssist.fix.aiBadge', 'AI explained')}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-2 text-sm leading-relaxed">{run.explanation}</p>
              </CardHeader>
              <CardContent className="space-y-5">
                {run.findings.length > 0 ? (
                  <ul className="space-y-2">
                    {run.findings.map((f) => (
                      <li key={f.code} className="border-border/70 rounded-lg border p-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" tone={severityTone(f.severity)}>
                            {f.severity === 'critical'
                              ? t('supportAssist.fix.severity.critical', 'Important')
                              : f.severity === 'warning'
                                ? t('supportAssist.fix.severity.warning', 'Check')
                                : t('supportAssist.fix.severity.info', 'Note')}
                          </Badge>
                          <span className="text-sm font-medium">{f.title}</span>
                        </div>
                        <p className="text-muted-foreground mt-1 text-xs">{f.detail}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="space-y-2">
                  <p className="text-sm font-medium">
                    {t('supportAssist.fix.tryThese', 'Try these, in order')}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {run.actions.map((a) => {
                      const done = takenAction(run, a.action);
                      return (
                        <Button
                          key={a.action}
                          variant={a.primary ? 'default' : 'outline'}
                          className="h-11 justify-start gap-2"
                          disabled={action.isPending || !canUse}
                          onClick={() => doAction(a.action, a.href)}
                        >
                          {busyAction === a.action ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : done ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : null}
                          {actionLabel[a.action]}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {lastResult && lastResult.status !== 'link' ? (
                  <div
                    className="bg-muted/40 rounded-lg p-3 text-sm"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        tone={
                          lastResult.status === 'success'
                            ? 'success'
                            : lastResult.status === 'failed'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {lastResult.status === 'success'
                          ? t('supportAssist.fix.result.success', 'Done')
                          : lastResult.status === 'failed'
                            ? t('supportAssist.fix.result.failed', 'Did not work')
                            : t('supportAssist.fix.result.pending', 'Follow these steps')}
                      </Badge>
                      <span className="font-medium">{actionLabel[lastResult.action]}</span>
                    </div>
                    {lastResult.message ? <p className="mt-1.5">{lastResult.message}</p> : null}
                    {lastResult.steps.length > 0 ? (
                      <ol className="text-muted-foreground mt-1.5 list-decimal space-y-0.5 pl-5 text-xs">
                        {lastResult.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                    ) : null}
                    {lastResult.ticketId ? (
                      <Link
                        href="/customer/support"
                        className="text-primary mt-1.5 inline-block text-xs underline"
                      >
                        {t('supportAssist.fix.seeTickets', 'See my tickets')}
                      </Link>
                    ) : null}
                  </div>
                ) : null}

                <div className="border-border/70 space-y-2 border-t pt-4">
                  {run.helped == null && canUse ? (
                    <>
                      <p className="text-sm font-medium">
                        {t('supportAssist.fix.didItHelp', 'Did this help?')}
                      </p>
                      <Textarea
                        value={comment}
                        maxLength={500}
                        rows={2}
                        placeholder={t(
                          'supportAssist.fix.commentPlaceholder',
                          'Anything to add? (optional)',
                        )}
                        aria-label={t(
                          'supportAssist.fix.commentPlaceholder',
                          'Anything to add? (optional)',
                        )}
                        onChange={(e) => setComment(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          disabled={feedback.isPending}
                          onClick={() => sendFeedback(true)}
                        >
                          <ThumbsUp className="mr-1.5 h-4 w-4" />
                          {t('supportAssist.fix.yes', 'Yes')}
                        </Button>
                        <Button
                          variant="outline"
                          disabled={feedback.isPending}
                          onClick={() => sendFeedback(false)}
                        >
                          <ThumbsDown className="mr-1.5 h-4 w-4" />
                          {t('supportAssist.fix.no', 'No')}
                        </Button>
                      </div>
                    </>
                  ) : run.helped == null ? null : (
                    <p className="text-muted-foreground text-sm">
                      {run.helped
                        ? t('supportAssist.fix.helpedYes', 'Glad it helped.')
                        : t(
                            'supportAssist.fix.helpedNo',
                            'Sorry it did not help. Use "Get help from support" and we will follow up.',
                          )}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="text-muted-foreground flex min-h-48 flex-col items-center justify-center gap-2 p-8 text-center text-sm">
                <Wand2 className="h-6 w-6" aria-hidden />
                {start.isPending
                  ? t('supportAssist.fix.waitHint', 'Checking your line, this takes a few seconds…')
                  : t('supportAssist.fix.idleHint', 'Press "Check my connection" to start.')}
              </CardContent>
            </Card>
          )}

          {runs.isError ? (
            <Card>
              <CardContent className="flex items-center justify-between gap-3 py-4 text-sm">
                <span className="text-muted-foreground">
                  {t('supportAssist.fix.recentError', 'Could not load your earlier checks.')}
                </span>
                <Button variant="outline" size="sm" onClick={() => void runs.refetch()}>
                  {t('common.retry', 'Retry')}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {recent.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  {t('supportAssist.fix.recent', 'Earlier checks')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-border/70 divide-y">
                  {recent.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="text-muted-foreground font-mono text-xs">
                        {when(r.createdAt)}
                      </span>
                      <Badge variant="outline" tone={verdictTone(r.verdict)}>
                        {verdictLabel[r.verdict]}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </CustomerPageShell>
  );
}
