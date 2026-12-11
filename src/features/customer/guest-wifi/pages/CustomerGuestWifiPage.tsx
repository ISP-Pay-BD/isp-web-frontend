'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Ban, Check, Smartphone, Wifi } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CustomerEmptyState,
  CustomerErrorState,
  CustomerLoadingSkeleton,
  CustomerPageShell,
} from '@/features/customer/shared';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { fromCents } from '@/features/admin/guest-wifi/schemas/guest.schema';
import { StatementsCard } from '../components/StatementsCard';
import { OwnerRatingsCard } from '../components/OwnerRatingsCard';
import {
  hhmm,
  purchaseTone,
  spotTone,
  taka,
  type GuestSpot,
} from '@/features/admin/guest-wifi/types';
import {
  payoutError,
  sharingError,
  useOwnerSummary,
  useRequestPayout,
  useSaveSharing,
  useSetDevice,
  useSpotDevices,
  type LedgerRow,
  type PayoutValues,
  type SharingValues,
} from '../hooks/useOwnerGuestWifi';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border/70 bg-card rounded-xl border p-4 shadow-sm">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function toSharing(s: GuestSpot): SharingValues {
  return {
    sharingEnabled: s.sharingEnabled,
    scheduleEnabled: s.scheduleEnabled,
    scheduleFrom: hhmm(s.scheduleFrom) || '08:00',
    scheduleTo: hhmm(s.scheduleTo) || '23:00',
    maxGuests: String(Math.min(s.maxGuests, 50)),
  };
}

function SpotCard({ spot, onDevices }: { spot: GuestSpot; onDevices: () => void }) {
  const { t, te } = useLocale();
  const save = useSaveSharing();
  const [v, setV] = useState<SharingValues>(() => toSharing(spot));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setV(toSharing(spot)), [spot]);

  const set = <K extends keyof SharingValues>(k: K, value: SharingValues[K]) =>
    setV((p) => ({ ...p, [k]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = sharingError(v);
    setError(err);
    if (err) return;
    try {
      await save.mutateAsync({ spotId: spot.id, values: v });
      toast.success(
        t('customer.guestWifi.saved', 'Saved. Your router picks it up within a minute.'),
      );
    } catch (x) {
      handleApiError(x);
    }
  };

  const statusText =
    spot.status === 'active'
      ? t('customer.guestWifi.online', 'Online')
      : spot.status === 'pending'
        ? t('customer.guestWifi.pending', 'Being set up')
        : t('customer.guestWifi.offline', 'Offline');

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">{spot.name}</CardTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {t('customer.guestWifi.guestsNow', '{n} guests online now', {
              n: String(spot.guestsOnline),
            })}
            {' · '}
            {t('customer.guestWifi.sales30', 'Sales 30 days: {amount}', {
              amount: taka(spot.revenue30dCents),
            })}
          </p>
        </div>
        <Badge variant="outline" tone={spotTone(spot.status)}>
          {statusText}
        </Badge>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <Label htmlFor={`share-${spot.id}`}>
                {t('customer.guestWifi.share', 'Share guest Wi-Fi')}
              </Label>
              <p className="text-muted-foreground text-xs">
                {t(
                  'customer.guestWifi.shareHint',
                  'Guests get their own network. They never see your devices or your password.',
                )}
              </p>
            </div>
            <Switch
              id={`share-${spot.id}`}
              checked={v.sharingEnabled}
              onCheckedChange={(x) => set('sharingEnabled', x === true)}
            />
          </div>
          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={`sched-${spot.id}`}>
                {t('customer.guestWifi.schedule', 'Only at these hours')}
              </Label>
              <Switch
                id={`sched-${spot.id}`}
                checked={v.scheduleEnabled}
                onCheckedChange={(x) => set('scheduleEnabled', x === true)}
              />
            </div>
            {v.scheduleEnabled ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`from-${spot.id}`}>{t('customer.guestWifi.from', 'From')}</Label>
                  <Input
                    id={`from-${spot.id}`}
                    type="time"
                    value={v.scheduleFrom}
                    onChange={(e) => set('scheduleFrom', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`to-${spot.id}`}>{t('customer.guestWifi.to', 'To')}</Label>
                  <Input
                    id={`to-${spot.id}`}
                    type="time"
                    value={v.scheduleTo}
                    onChange={(e) => set('scheduleTo', e.target.value)}
                  />
                </div>
              </div>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`max-${spot.id}`}>
              {t('customer.guestWifi.maxGuests', 'Most guests at once (1–50)')}
            </Label>
            <Input
              id={`max-${spot.id}`}
              inputMode="numeric"
              className="w-32"
              value={v.maxGuests}
              onChange={(e) => set('maxGuests', e.target.value)}
            />
          </div>
          {error ? <p className="text-destructive text-xs">{te(error)}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onDevices}>
              <Smartphone className="mr-1.5 h-4 w-4" />
              {t('customer.guestWifi.devices', 'Devices')}
            </Button>
            <Can code="Portal.GuestWifi.Manage">
              <Button type="submit" disabled={save.isPending}>
                {t('common.save', 'Save')}
              </Button>
            </Can>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function DevicesDialog({ spot, onClose }: { spot: GuestSpot | null; onClose: () => void }) {
  const { t } = useLocale();
  const devices = useSpotDevices(spot?.id ?? null);
  const setDevice = useSetDevice();

  const change = (deviceId: number, status: 'allowed' | 'blocked') => {
    if (!spot) return;
    setDevice.mutate(
      { spotId: spot.id, deviceId, status },
      {
        onSuccess: () =>
          toast.success(
            status === 'blocked'
              ? t('customer.guestWifi.blocked', 'Blocked. It drops off within a minute.')
              : t('customer.guestWifi.allowed', 'Allowed'),
          ),
      },
    );
  };

  const list = devices.data ?? [];

  return (
    <Dialog open={spot !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {t('customer.guestWifi.devicesTitle', 'Devices on {name}', { name: spot?.name ?? '' })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'customer.guestWifi.devicesHint',
              'Block a guest device you do not want on your Wi-Fi.',
            )}
          </DialogDescription>
        </DialogHeader>
        {devices.isLoading ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            {t('customer.guestWifi.loading', 'Loading…')}
          </p>
        ) : list.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            {t('customer.guestWifi.noDevices', 'Your router has not reported any devices yet.')}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {list.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{d.hostname || d.macAddress}</p>
                  <p className="text-muted-foreground font-mono text-xs">
                    {d.macAddress} ·{' '}
                    {d.network === 'guest'
                      ? t('customer.guestWifi.netGuest', 'Guest')
                      : t('customer.guestWifi.netPrivate', 'Home')}{' '}
                    · {when(d.lastSeenAt)}
                  </p>
                </div>
                {d.status === 'blocked' ? (
                  <Can code="Portal.GuestWifi.Manage">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={setDevice.isPending}
                      onClick={() => change(d.id, 'allowed')}
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      {t('customer.guestWifi.allow', 'Allow')}
                    </Button>
                  </Can>
                ) : (
                  <Can code="Portal.GuestWifi.Manage">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={setDevice.isPending}
                      onClick={() => change(d.id, 'blocked')}
                    >
                      <Ban className="mr-1 h-3.5 w-3.5" />
                      {t('customer.guestWifi.block', 'Block')}
                    </Button>
                  </Can>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PayoutCard({ balanceCents, minCents }: { balanceCents: number; minCents: number }) {
  const { t, te } = useLocale();
  const request = useRequestPayout();
  const [v, setV] = useState<PayoutValues>({ amount: '', method: 'bill_credit', account: '' });
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = payoutError(v, balanceCents, minCents);
    setError(err);
    if (err) return;
    try {
      await request.mutateAsync(v);
      toast.success(
        t('customer.guestWifi.payoutSent', 'Payout requested. Your ISP will pay it soon.'),
      );
      setV((p) => ({ ...p, amount: '' }));
    } catch (x) {
      handleApiError(x);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {t('customer.guestWifi.payoutTitle', 'Get paid')}
        </CardTitle>
        <p className="text-muted-foreground text-xs">
          {t('customer.guestWifi.payoutMin', 'Smallest payout: {amount}', {
            amount: taka(minCents),
          })}
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="po-amount">{t('customer.guestWifi.amount', 'Amount (BDT)')}</Label>
              <Input
                id="po-amount"
                inputMode="decimal"
                placeholder={fromCents(Math.max(balanceCents, 0))}
                value={v.amount}
                onChange={(e) => setV((p) => ({ ...p, amount: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-method">{t('customer.guestWifi.method', 'How')}</Label>
              <Select
                value={v.method}
                onValueChange={(x) =>
                  x && setV((p) => ({ ...p, method: x as PayoutValues['method'] }))
                }
                items={[
                  {
                    value: 'bill_credit',
                    label: t('customer.guestWifi.billCredit', 'Take it off my bill'),
                  },
                  { value: 'bkash', label: t('customer.guestWifi.bkash', 'Send to bKash') },
                ]}
              >
                <SelectTrigger id="po-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bill_credit">
                    {t('customer.guestWifi.billCredit', 'Take it off my bill')}
                  </SelectItem>
                  <SelectItem value="bkash">
                    {t('customer.guestWifi.bkash', 'Send to bKash')}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {v.method === 'bkash' ? (
            <div className="space-y-1.5">
              <Label htmlFor="po-account">
                {t('customer.guestWifi.bkashNumber', 'bKash number')}
              </Label>
              <Input
                id="po-account"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={v.account}
                onChange={(e) => setV((p) => ({ ...p, account: e.target.value }))}
              />
            </div>
          ) : null}
          {error ? <p className="text-destructive text-xs">{te(error)}</p> : null}
          <div className="flex justify-end">
            <Can code="Portal.GuestWifi.Manage">
              <Button type="submit" disabled={request.isPending || balanceCents < minCents}>
                {t('customer.guestWifi.request', 'Request payout')}
              </Button>
            </Can>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function CustomerGuestWifiPage() {
  const { t } = useLocale();
  const summary = useOwnerSummary();
  const [devicesFor, setDevicesFor] = useState<GuestSpot | null>(null);

  const title = t('customer.guestWifi.title', 'Guest Wi-Fi earnings');
  const subtitle = t(
    'customer.guestWifi.subtitle',
    'Share a separate guest network from your router and earn from every pass guests buy.',
  );

  if (summary.isLoading) {
    return (
      <CustomerPageShell title={title} subtitle={subtitle}>
        <CustomerLoadingSkeleton />
      </CustomerPageShell>
    );
  }
  if (summary.isError || !summary.data) {
    return (
      <CustomerPageShell title={title} subtitle={subtitle}>
        <CustomerErrorState
          message={summary.error?.message || undefined}
          onRetry={() => summary.refetch()}
        />
      </CustomerPageShell>
    );
  }

  const s = summary.data;
  const ledgerLabel = (r: LedgerRow) =>
    r.kind === 'earning'
      ? t('customer.guestWifi.ledgerEarning', 'Guest pass sale')
      : r.kind === 'payout'
        ? t('customer.guestWifi.ledgerPayout', 'Payout')
        : r.kind === 'payout_back'
          ? t('customer.guestWifi.ledgerBack', 'Payout returned')
          : t('customer.guestWifi.ledgerAdjust', 'Adjustment');
  const payoutStatus = (st: string) =>
    st === 'paid'
      ? t('customer.guestWifi.paid', 'Paid')
      : st === 'rejected'
        ? t('customer.guestWifi.rejected', 'Rejected')
        : t('customer.guestWifi.requested', 'Requested');

  if (s.spots.length === 0) {
    return (
      <CustomerPageShell title={title} subtitle={subtitle}>
        <CustomerEmptyState
          icon={<Wifi className="text-muted-foreground h-5 w-5" />}
          title={t('customer.guestWifi.noSpots', 'Your router is not a guest Wi-Fi spot yet')}
          description={t(
            'customer.guestWifi.noSpotsDesc',
            'Ask your ISP to turn on guest Wi-Fi sharing. You earn {share}% of every pass sold on your router.',
            { share: String(s.sharePercent) },
          )}
        />
      </CustomerPageShell>
    );
  }

  return (
    <CustomerPageShell title={title} subtitle={subtitle}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('customer.guestWifi.balance', 'Balance')} value={taka(s.balanceCents)} />
        <Stat
          label={t('customer.guestWifi.earned30', 'Earned, 30 days')}
          value={taka(s.earned30dCents)}
        />
        <Stat
          label={t('customer.guestWifi.earnedTotal', 'Earned in total')}
          value={taka(s.earnedTotalCents)}
        />
        <Stat
          label={t('customer.guestWifi.yourShare', 'Your share')}
          value={`${s.sharePercent}%`}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {s.spots.map((spot) => (
          <SpotCard key={spot.id} spot={spot} onDevices={() => setDevicesFor(spot)} />
        ))}
      </div>
      <OwnerRatingsCard />
      <div className="grid gap-4 lg:grid-cols-2">
        <PayoutCard balanceCents={s.balanceCents} minCents={s.minPayoutCents} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t('customer.guestWifi.payouts', 'Payout requests')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {s.payouts.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {t('customer.guestWifi.noPayouts', 'No payouts yet.')}
              </p>
            ) : (
              <ul className="divide-border divide-y">
                {s.payouts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div>
                      <p className="font-mono tabular-nums">{taka(p.amountCents)}</p>
                      <p className="text-muted-foreground text-xs">{when(p.createdAt)}</p>
                    </div>
                    <Badge variant="outline" tone={purchaseTone(p.status)}>
                      {payoutStatus(p.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t('customer.guestWifi.ledger', 'Earnings history')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {s.ledger.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t(
                'customer.guestWifi.noLedger',
                'Nothing yet. Earnings show up here when guests buy a pass.',
              )}
            </p>
          ) : (
            <ul className="divide-border divide-y">
              {s.ledger.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <p>{ledgerLabel(r)}</p>
                    <p className="text-muted-foreground text-xs">{when(r.createdAt)}</p>
                  </div>
                  <span
                    className={`font-mono tabular-nums ${r.amountCents < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}
                  >
                    {r.amountCents < 0 ? '−' : '+'}
                    {taka(Math.abs(r.amountCents))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <StatementsCard />
      <DevicesDialog spot={devicesFor} onClose={() => setDevicesFor(null)} />
    </CustomerPageShell>
  );
}
