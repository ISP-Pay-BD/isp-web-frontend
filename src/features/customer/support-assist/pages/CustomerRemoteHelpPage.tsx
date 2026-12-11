'use client';

import { useCan } from '@/lib/permissions';
import { useEffect, useMemo, useState } from 'react';
import { Headset, KeyRound, ScreenShare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  CustomerEmptyState,
  CustomerErrorState,
  CustomerLoadingSkeleton,
  CustomerPageShell,
} from '@/features/customer/shared';
import { useLocale } from '@/i18n/locale-context';
import { mmss, spacedCode } from '@/features/admin/remote-access/types';
import { when } from '@/features/admin/radius/types';
import { ChatThread } from '@/features/shared/support-assist/ChatThread';
import { useChatStream } from '@/features/shared/support-assist/useChatStream';
import {
  sessionSecondsLeft,
  type CustomerRemoteSession,
} from '@/features/shared/support-assist/types';
import {
  useAppStoreUrl,
  useEndMyRemoteSession,
  useMyRemoteSessions,
  useRequestRemoteHelp,
} from '../hooks/use-support-assist';

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function SessionChat({ session }: { session: CustomerRemoteSession }) {
  const chat = useChatStream(`/v1/support-assist/my/remote-sessions/${session.id}`);
  const canWrite = useCan()('Portal.RemoteHelp.Use');
  return (
    <ChatThread
      viewer="customer"
      messages={chat.messages}
      peerTyping={chat.peerTyping}
      live={chat.live && session.live}
      error={chat.error}
      onSend={(body) => chat.send(body)}
      onTyping={chat.typing}
      readOnly={!canWrite}
    />
  );
}

export function CustomerRemoteHelpPage() {
  const { t } = useLocale();
  const sessions = useMyRemoteSessions();
  const rows = useMemo(() => sessions.data ?? [], [sessions.data]);
  const active = rows.find((s) => s.live) ?? null;
  const past = rows.filter((s) => !s.live);
  const [viewing, setViewing] = useState<number | null>(null);
  const now = useNow(active != null);
  const canUse = useCan()('Portal.RemoteHelp.Use');
  const requestHelp = useRequestRemoteHelp();
  const endSession = useEndMyRemoteSession();
  const storeUrl = useAppStoreUrl().data;
  const shown = viewing != null ? (rows.find((s) => s.id === viewing) ?? null) : active;

  const title = t('supportAssist.remote.title', 'Remote help');
  const crumbs = [
    { label: t('customer.nav.home', 'Customer'), href: '/customer/dashboard' },
    { label: title },
  ];

  if (sessions.isLoading) {
    return (
      <CustomerPageShell title={title} breadcrumbs={crumbs}>
        <CustomerLoadingSkeleton variant="support" />
      </CustomerPageShell>
    );
  }
  if (sessions.isError) {
    return (
      <CustomerPageShell title={title} breadcrumbs={crumbs}>
        <CustomerErrorState message={sessions.error?.message} onRetry={() => sessions.refetch()} />
      </CustomerPageShell>
    );
  }

  const askButton =
    canUse && !active ? (
      <Button disabled={requestHelp.isPending} onClick={() => requestHelp.mutate()}>
        <Headset className="mr-1.5 h-4 w-4" aria-hidden />
        {t('supportAssist.remote.ask', 'Ask for help')}
      </Button>
    ) : null;

  const statusLabel = (s: CustomerRemoteSession) =>
    s.status === 'requested'
      ? t('supportAssist.remote.status.requested', 'Waiting for support')
      : s.status === 'pending'
        ? t('supportAssist.remote.status.pending', 'Waiting for the code')
        : s.status === 'paired'
          ? t('supportAssist.remote.status.paired', 'Connected')
          : s.status === 'ended'
            ? t('supportAssist.remote.status.ended', 'Ended')
            : t('supportAssist.remote.status.expired', 'Expired');

  return (
    <CustomerPageShell
      title={title}
      subtitle={t(
        'supportAssist.remote.subtitle',
        'When our support team opens your router remotely, you see the session here and can chat with them.',
      )}
      breadcrumbs={crumbs}
    >
      <div className="space-y-6">
        {shown && askButton ? <div>{askButton}</div> : null}
        {shown ? (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ScreenShare className="text-primary h-4 w-4" aria-hidden />
                    {shown.staffName
                      ? t('supportAssist.remote.withStaff', 'Session with {name}', {
                          name: shown.staffName,
                        })
                      : t('supportAssist.remote.session', 'Remote session')}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">{shown.routerUrl}</CardDescription>
                  {shown.viewerName ? (
                    <p className="text-muted-foreground text-xs">
                      {t('supportAssist.remote.openedBy', '{name} opened your router', {
                        name: shown.viewerName,
                      })}
                    </p>
                  ) : null}
                  {shown.note ? (
                    <p className="text-muted-foreground text-xs">{shown.note}</p>
                  ) : null}
                </div>
                <div className="text-right">
                  <Badge
                    variant="outline"
                    tone={shown.status === 'paired' ? 'success' : shown.live ? 'info' : 'neutral'}
                  >
                    {statusLabel(shown)}
                  </Badge>
                  {shown.live ? (
                    <>
                      <p className="text-muted-foreground mt-1 text-xs">
                        {shown.status === 'requested'
                          ? t('supportAssist.remote.requestExpires', 'Request expires in')
                          : shown.status === 'pending'
                            ? t('supportAssist.remote.codeExpires', 'Code expires in')
                            : t('supportAssist.remote.endsIn', 'Session ends in')}
                      </p>
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {mmss(sessionSecondsLeft(shown, now))}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {shown.live && shown.status === 'requested' ? (
                <p className="bg-muted/40 rounded-lg p-4 text-center text-sm">
                  {t(
                    'supportAssist.remote.waitingStaff',
                    'Your request is with our support team. You get a code here when someone takes it.',
                  )}
                </p>
              ) : null}
              {shown.live && shown.status === 'pending' ? (
                <div className="bg-muted/40 rounded-lg p-4 text-center">
                  {shown.code ? (
                    <>
                      <p className="text-muted-foreground text-xs">
                        {t(
                          'supportAssist.remote.enterCode',
                          'Open the ISP app, go to Remote Help while on your Wi-Fi, and connect with this code',
                        )}
                      </p>
                      <p className="my-2 flex items-center justify-center gap-2 font-mono text-4xl font-bold tracking-[0.2em] tabular-nums">
                        <KeyRound className="text-primary h-6 w-6" aria-hidden />
                        {spacedCode(shown.code)}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      {t(
                        'supportAssist.remote.codeByPhone',
                        'Your support agent will give you a 6-digit code on the phone or in the chat below.',
                      )}
                    </p>
                  )}
                </div>
              ) : null}
              {shown.live && shown.status === 'pending' && storeUrl ? (
                <p className="text-center text-sm">
                  <a
                    href={storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary font-medium hover:underline"
                  >
                    {t('supportAssist.remote.getApp', 'Get the ISP app')}
                  </a>
                </p>
              ) : null}
              {shown.live && canUse ? (
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={endSession.isPending}
                  onClick={() => endSession.mutate(shown.id)}
                >
                  {t('supportAssist.remote.stop', 'End session')}
                </Button>
              ) : null}
              <SessionChat key={shown.id} session={shown} />
              {viewing != null && active ? (
                <Button variant="outline" size="sm" onClick={() => setViewing(null)}>
                  {t('supportAssist.remote.backToActive', 'Back to the live session')}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 text-center">
            <CustomerEmptyState
              icon={<Headset className="text-muted-foreground h-5 w-5" />}
              title={t('supportAssist.remote.noneTitle', 'No remote session right now')}
              description={t(
                'supportAssist.remote.noneDesc',
                'Ask for help with your router. When support takes your request, the session appears here.',
              )}
            />
            {askButton}
          </div>
        )}

        {past.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {t('supportAssist.remote.history', 'Past sessions')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-border/70 divide-y">
                {past.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {s.staffName ?? t('supportAssist.remote.session', 'Remote session')}
                      </p>
                      <p className="text-muted-foreground font-mono text-xs">{when(s.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" tone="neutral">
                        {statusLabel(s)}
                      </Badge>
                      <Button variant="ghost" size="sm" onClick={() => setViewing(s.id)}>
                        {t('supportAssist.remote.viewChat', 'View chat')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </CustomerPageShell>
  );
}
