'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Copy, ExternalLink, History, Plus, Square, TimerReset } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { formatBytes } from '@/features/admin/hotspot/utils';
import { CustomerPicker } from '@/features/admin/customer-payments/components/CustomerPicker';
import type { CustomerOption } from '@/features/admin/customer-payments/types';
import {
  useAcceptRemote,
  useCreateRemote,
  useEndRemote,
  useExtendRemote,
  useOpenRemote,
  useRemoteEvents,
  useRemoteSessions,
} from '../hooks/useRemoteAccess';
import { RemoteChatPanel } from '../components/RemoteChatPanel';
import {
  isLive,
  lanUrlOk,
  mmss,
  secondsLeft,
  spacedCode,
  statusTone,
  type RemoteSession,
} from '../types';

/** Re-renders every second while something is counting down. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function CreateDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (session: RemoteSession, code: string) => void;
}) {
  const { t } = useLocale();
  const create = useCreateRemote();
  const [customer, setCustomer] = useState<CustomerOption | null>(null);
  const [routerUrl, setRouterUrl] = useState('');
  const [note, setNote] = useState('');
  const urlBad = routerUrl.trim() !== '' && !lanUrlOk(routerUrl);

  useEffect(() => {
    if (open) {
      setCustomer(null);
      setRouterUrl('');
      setNote('');
    }
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (urlBad) return;
    try {
      const res = await create.mutateAsync({
        customerId: customer ? Number(customer.id) : null,
        routerUrl,
        note,
      });
      onCreated(res.session, res.code);
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{t('admin.remote.create.title', 'New remote session')}</DialogTitle>
          <DialogDescription>
            {t(
              'admin.remote.create.hint',
              'You get a 6-digit code. Read it to the customer; they enter it in the ISP app under Remote Help while on their Wi-Fi.',
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label>{t('admin.remote.create.customer', 'Customer (optional)')}</Label>
            <CustomerPicker value={customer} onChange={setCustomer} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="remote-url">
              {t('admin.remote.create.routerUrl', 'Router address')}
            </Label>
            <Input
              id="remote-url"
              className="font-mono"
              value={routerUrl}
              onChange={(e) => setRouterUrl(e.target.value)}
              aria-invalid={urlBad || undefined}
              placeholder={t('admin.remote.create.routerAuto', "Automatic (the phone's router)")}
            />
            {urlBad ? (
              <p className="text-destructive text-xs">
                {t(
                  'admin.remote.create.urlBad',
                  'Use a LAN address like http://192.168.0.1 (no path).',
                )}
              </p>
            ) : (
              <p className="text-muted-foreground text-xs">
                {t(
                  'admin.remote.create.routerUrlHint',
                  "Leave empty to use the router the customer's phone is connected to. Type an address only for a different device, e.g. http://192.168.1.1",
                )}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="remote-note">{t('admin.remote.create.note', 'Note')}</Label>
            <Input
              id="remote-note"
              maxLength={255}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('admin.remote.create.notePlaceholder', 'e.g. Wi-Fi password change')}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending || urlBad}>
              {t('admin.remote.create.submit', 'Get code')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LivePanel({
  session,
  code,
  now,
  onEnd,
  onEvents,
  onCode,
}: {
  session: RemoteSession;
  code: string | null;
  now: number;
  onEnd: () => void;
  onEvents: () => void;
  onCode: (id: number, code: string) => void;
}) {
  const { t } = useLocale();
  const open = useOpenRemote();
  const extend = useExtendRemote();
  const accept = useAcceptRemote();
  const [asking, setAsking] = useState(false);
  const [customerCode, setCustomerCode] = useState('');
  const left = secondsLeft(session, now);

  const openRouter = (typed?: string) => {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the link.
    const tab = window.open('about:blank', '_blank');
    open.mutate(
      { id: session.id, code: typed },
      {
        onSuccess: (res) => {
          setAsking(false);
          if (tab) {
            tab.opener = null;
            tab.location.href = res.proxyUrl;
          } else {
            window.open(res.proxyUrl, '_blank', 'noopener');
          }
        },
        onError: () => tab?.close(),
      },
    );
  };

  return (
    <div className="border-border/70 bg-card rounded-xl border p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline" tone={statusTone(session)}>
              {session.status === 'requested'
                ? t('admin.remote.status.requested', 'Customer asked for help')
                : session.status === 'pending'
                  ? t('admin.remote.status.waiting', 'Waiting for the customer')
                  : session.relayOnline
                    ? t('admin.remote.status.online', 'Relay connected')
                    : t('admin.remote.status.offline', 'Relay not responding')}
            </Badge>
            <span className="text-muted-foreground font-mono text-xs">#{session.id}</span>
          </div>
          <p className="text-foreground text-sm font-medium">
            {session.customerName ?? t('admin.remote.noCustomer', 'No customer linked')}
          </p>
          <p className="text-muted-foreground font-mono text-xs">{session.routerUrl}</p>
          {session.relayInfo ? (
            <p className="text-muted-foreground text-xs">{session.relayInfo}</p>
          ) : null}
          {session.status === 'paired' ? (
            <p className="text-muted-foreground text-xs">
              {session.pairerVerified
                ? t('admin.remote.pairerVerified', "Connected from the customer's own login")
                : t('admin.remote.pairerUnverified', "Device not verified as the customer's login")}
            </p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-xs">
            {session.status === 'requested'
              ? t('admin.remote.waitingSince', 'Request expires in')
              : session.status === 'pending'
                ? t('admin.remote.codeExpires', 'Code expires in')
                : t('admin.remote.sessionEnds', 'Session ends in')}
          </p>
          <p className="font-mono text-2xl font-semibold tabular-nums">{mmss(left)}</p>
        </div>
      </div>

      {session.status === 'requested' ? (
        <p className="bg-muted/40 mt-4 rounded-lg p-4 text-center text-sm">
          {t(
            'admin.remote.requestedHelp',
            'Accept to get a code. It also appears in the customer app, so they only need to press Connect.',
          )}
        </p>
      ) : session.status === 'pending' ? (
        <div className="bg-muted/40 mt-4 rounded-lg p-4 text-center">
          {code ? (
            <>
              <p className="text-muted-foreground text-xs">
                {t('admin.remote.readCode', 'Read this code to the customer')}
              </p>
              <p className="my-2 font-mono text-4xl font-bold tracking-[0.2em] tabular-nums">
                {spacedCode(code)}
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  void navigator.clipboard?.writeText(code);
                  toast.success(t('admin.remote.copied', 'Code copied'));
                }}
              >
                <Copy className="mr-1.5 h-4 w-4" />
                {t('admin.remote.copy', 'Copy code')}
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t(
                'admin.remote.codeHidden',
                'The code is shown only once. End this session and start a new one if it was lost.',
              )}
            </p>
          )}
          <p className="text-muted-foreground mt-3 text-xs">
            {t(
              'admin.remote.relayHelp',
              'The customer opens the ISP app, goes to Remote Help while on their Wi-Fi, and enters the code.',
            )}
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground mt-3 text-xs">
          {t('admin.remote.traffic', '{n} requests · {bytes} relayed', {
            n: String(session.requestsRelayed),
            bytes: formatBytes(session.bytesRelayed),
          })}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {session.status === 'requested' ? (
          <Button
            disabled={accept.isPending}
            onClick={() =>
              accept.mutate(session.id, {
                onSuccess: (res) => onCode(res.session.id, res.code),
              })
            }
          >
            {t('admin.remote.accept', 'Accept and get code')}
          </Button>
        ) : null}
        <Button
          onClick={() => (session.needsCode ? setAsking(true) : openRouter())}
          disabled={session.status !== 'paired' || !session.relayOnline || open.isPending}
        >
          <ExternalLink className="mr-1.5 h-4 w-4" />
          {t('admin.remote.openRouter', 'Open router')}
        </Button>
        <Button
          variant="outline"
          disabled={session.status !== 'paired' || extend.isPending}
          onClick={() =>
            extend.mutate(session.id, {
              onSuccess: () => toast.success(t('admin.remote.extended', 'Extended by 30 minutes')),
            })
          }
        >
          <TimerReset className="mr-1.5 h-4 w-4" />
          {t('admin.remote.extend', '+30 min')}
        </Button>
        <Button variant="outline" onClick={onEvents}>
          <History className="mr-1.5 h-4 w-4" />
          {t('admin.remote.events', 'Activity')}
        </Button>
        <Button variant="destructive" onClick={onEnd}>
          <Square className="mr-1.5 h-4 w-4" />
          {t('admin.remote.end', 'End session')}
        </Button>
      </div>

      <RemoteChatPanel session={session} code={code} />

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>{t('admin.remote.customerCode', "Customer's code")}</DialogTitle>
            <DialogDescription>
              {t(
                'admin.remote.customerCodeHint',
                'Ask the customer for the 4-digit code shown in their app.',
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (customerCode.length === 4) openRouter(customerCode);
            }}
          >
            <Input
              inputMode="numeric"
              maxLength={4}
              autoFocus
              aria-label={t('admin.remote.customerCode', "Customer's code")}
              className="text-center font-mono text-2xl tracking-[0.4em]"
              value={customerCode}
              onChange={(e) => setCustomerCode(e.target.value.replace(/\D/g, ''))}
            />
            <DialogFooter>
              <Button type="submit" disabled={customerCode.length !== 4 || open.isPending}>
                {t('admin.remote.openRouter', 'Open router')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EventsDialog({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { t } = useLocale();
  const events = useRemoteEvents(id);
  const rows = events.data ?? [];
  return (
    <Dialog open={id != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[80dvh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('admin.remote.eventsTitle', 'Session activity')}</DialogTitle>
        </DialogHeader>
        {events.isLoading ? (
          <p className="text-muted-foreground text-sm">{t('common.loading', 'Loading...')}</p>
        ) : rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t('admin.remote.noEvents', 'Nothing yet')}
          </p>
        ) : (
          <ul className="space-y-2">
            {rows.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 text-sm">
                <span>
                  <span className="font-medium">{t(`admin.remote.event.${e.kind}`, e.kind)}</span>
                  {e.detail ? <span className="text-muted-foreground"> · {e.detail}</span> : null}
                </span>
                <span className="text-muted-foreground shrink-0 font-mono text-xs">
                  {when(e.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function RemoteAccessPage() {
  const { t } = useLocale();
  // Codes are shown once: keep the ones created in this tab.
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [ending, setEnding] = useState<RemoteSession | null>(null);
  const [eventsFor, setEventsFor] = useState<number | null>(null);
  const [fastPoll, setFastPoll] = useState(false);
  const sessions = useRemoteSessions(fastPoll);
  const end = useEndRemote();

  const live = useMemo(() => (sessions.data ?? []).filter(isLive), [sessions.data]);
  const history = useMemo(() => (sessions.data ?? []).filter((s) => !isLive(s)), [sessions.data]);
  useEffect(() => setFastPoll(live.length > 0), [live.length]);
  const now = useNow(live.length > 0);

  const columns = useMemo<LegacyColumnDef<RemoteSession, unknown>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: t('admin.remote.colStarted', 'Started'),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {when(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: 'customerName',
        header: t('admin.remote.colCustomer', 'Customer'),
        enableHiding: false,
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="text-foreground text-sm font-medium">
              {row.original.customerName ?? '—'}
            </p>
            <p className="text-muted-foreground font-mono">{row.original.routerUrl}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('admin.remote.colStatus', 'Status'),
        cell: ({ row }) => (
          <div className="text-xs">
            <Badge variant="outline" tone="neutral">
              {row.original.status === 'expired'
                ? t('admin.remote.status.expired', 'Expired')
                : t('admin.remote.status.ended', 'Ended')}
            </Badge>
            {row.original.endReason ? (
              <p className="text-muted-foreground mt-0.5">
                {t(`admin.remote.reason.${row.original.endReason}`, row.original.endReason)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'requestsRelayed',
        header: t('admin.remote.colTraffic', 'Traffic'),
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">
            {row.original.requestsRelayed} · {formatBytes(row.original.bytesRelayed)}
          </span>
        ),
      },
      {
        accessorKey: 'note',
        header: t('admin.remote.colNote', 'Note'),
        cell: ({ row }) => <span className="text-xs">{row.original.note ?? '—'}</span>,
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
              aria-label={t('admin.remote.events', 'Activity')}
              onClick={() => setEventsFor(row.original.id)}
            >
              <History className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.remote.title', 'Remote router access')}
        subtitle={t(
          'admin.remote.subtitle',
          "Open a customer's home router from here for 30 minutes, without port forwarding. The customer shares it with a 6-digit code.",
        )}
        breadcrumb={[{ label: 'Dashboard', url: '/admin/dashboard' }, { label: 'Remote access' }]}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t('admin.remote.new', 'New session')}
          </Button>
        }
      />

      {sessions.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.remote.loadFailed', 'Could not load remote sessions')}
          description={sessions.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => sessions.refetch()}
        />
      ) : (
        <>
          {live.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {live.map((s) => (
                <LivePanel
                  key={s.id}
                  session={s}
                  code={codes[s.id] ?? null}
                  now={now}
                  onEnd={() => setEnding(s)}
                  onEvents={() => setEventsFor(s.id)}
                  onCode={(id, code) => setCodes((c) => ({ ...c, [id]: code }))}
                />
              ))}
            </div>
          ) : null}
          <DataTable
            columns={columns}
            data={history}
            isLoading={sessions.isLoading}
            getRowId={(r) => String(r.id)}
            searchPlaceholder={t('admin.remote.search', 'Search customer or note...')}
            emptyTitle={t('admin.remote.empty', 'No past sessions')}
            emptyDescription={t(
              'admin.remote.emptyDesc',
              'Finished and expired sessions are listed here with their traffic.',
            )}
          />
        </>
      )}

      <CreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(s, code) => {
          setCodes((c) => ({ ...c, [s.id]: code }));
          setFastPoll(true);
        }}
      />
      <EventsDialog id={eventsFor} onClose={() => setEventsFor(null)} />
      <ConfirmDialog
        open={ending !== null}
        onOpenChange={(o) => !o && setEnding(null)}
        title={t('admin.remote.endTitle', 'End this session?')}
        description={t(
          'admin.remote.endDesc',
          'The router link stops working at once and the relay on the customer side stops.',
        )}
        confirmLabel={t('admin.remote.end', 'End session')}
        destructive
        onConfirm={() => {
          if (!ending) return;
          end.mutate(ending.id, {
            onSuccess: () => toast.success(t('admin.remote.ended', 'Session ended')),
          });
          setEnding(null);
        }}
      />
    </div>
  );
}
