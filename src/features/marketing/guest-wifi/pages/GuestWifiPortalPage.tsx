'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Loader2, Smartphone, Ticket, Wifi, WifiOff, Zap } from 'lucide-react';
import { useTranslations } from '@/i18n/locale-context';
import {
  clock,
  cleanPhone,
  GuestApiError,
  guestApi,
  guestToken,
  nasMemory,
  readNasParams,
  macMemory,
  type ActivePass,
  type NasParams,
} from '../api';
import { GuestPaySection } from '../components/GuestPaySection';
import { brandStyles } from '../experience/branding';
import { deviceStore, rememberThisDevice } from '../experience/api';
import {
  BrandHeader,
  GuestExtras,
  IdentityGate,
  RatingBadge,
  RememberToggle,
  TermsNote,
  useSilentSignIn,
  WatchAdCard,
} from '../experience/GuestExperienceParts';
import type { PayMethod } from '../payments';

const shell =
  'relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-landing-bg px-4 py-10 text-white';
const card =
  'relative z-10 w-full max-w-md space-y-6 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md sm:p-8';
const input =
  'h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 text-base text-white placeholder:text-white/35 outline-none transition-colors focus:border-white/40';
const primary =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--gw-primary,#ffffff)] px-4 text-sm font-semibold text-[var(--gw-primary-fg,#0f172a)] transition-opacity hover:opacity-90 disabled:opacity-50';
const ghost =
  'inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm text-white/85 transition-colors hover:bg-white/5 disabled:opacity-50';

function useCountdown(pass: ActivePass | null | undefined) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!pass) return;
    const end = Date.now() + pass.secondsLeft * 1000;
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [pass]);
  return left;
}

/** Public captive page a guest lands on after joining the open guest SSID. */
export function GuestWifiPortalPage({ code }: { code: string }) {
  const t = useTranslations();
  const search = useSearchParams();
  const qc = useQueryClient();
  const payment = search.get('payment');

  const nas = useMemo<NasParams | null>(() => {
    macMemory.save(code, search.get('mac'));
    const fresh = readNasParams(new URLSearchParams(search.toString()));
    if (fresh) {
      nasMemory.save(code, fresh);
      return fresh;
    }
    return nasMemory.load(code);
  }, [code, search]);

  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(guestToken.get(code)), [code]);
  const silentSignIn = useSilentSignIn(code, token, setToken);
  const [remember, setRemember] = useState(true);

  const info = useQuery({
    queryKey: ['guest-wifi', 'info', code],
    queryFn: () => guestApi.info(code),
    retry: 1,
  });
  const me = useQuery({
    queryKey: ['guest-wifi', 'me', code, token],
    queryFn: () => guestApi.me(code),
    enabled: !!token,
    retry: false,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (me.error instanceof GuestApiError && me.error.status === 401) setToken(null);
  }, [me.error]);

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [voucher, setVoucher] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const autoConnected = useRef(false);

  useEffect(() => {
    if (!otpSentTo) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [otpSentTo]);

  const left = useCountdown(me.data?.active);
  const failed = t('marketing.guestWifi.failed', 'Something went wrong. Try again.');

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : failed);
    } finally {
      setBusy(null);
    }
  };

  const connect = useCallback(async () => {
    if (!nas) {
      setError(
        t(
          'marketing.guestWifi.noRouter',
          'Open this page from the Wi-Fi sign-in screen to go online. Disconnect and join {ssid} again.',
          { ssid: info.data?.ssid ?? '' },
        ),
      );
      return;
    }
    setBusy('connect');
    setError(null);
    try {
      const { url } = await guestApi.login(code, nas);
      window.location.href = url;
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : failed);
    }
  }, [code, failed, info.data?.ssid, nas, t]);

  // Back from bKash with a paid pass: go online straight away.
  useEffect(() => {
    const ready = me.data?.active || me.data?.subscription;
    if (payment === 'ok' && ready && nas && !autoConnected.current) {
      autoConnected.current = true;
      void connect();
    }
  }, [payment, me.data?.active, me.data?.subscription, nas, connect]);

  const sendOtp = (e?: FormEvent) => {
    e?.preventDefault();
    const p = cleanPhone(otpSentTo ?? phone);
    if (!p) {
      setError(
        t('marketing.guestWifi.badPhone', 'Enter an 11-digit mobile number like 017XXXXXXXX'),
      );
      return;
    }
    void run('otp', async () => {
      const r = await guestApi.requestOtp(code, p);
      setOtpSentTo(p);
      setOtp('');
      setResendAt(Date.now() + r.resendAfterSecs * 1000);
      setNow(Date.now());
    });
  };

  const verify = (e: FormEvent) => {
    e.preventDefault();
    if (!otpSentTo || !/^\d{6}$/.test(otp.trim())) {
      setError(t('marketing.guestWifi.badOtp', 'Enter the 6-digit code from the SMS'));
      return;
    }
    void run('verify', async () => {
      const r = await guestApi.verify(code, otpSentTo, otp.trim());
      guestToken.set(code, r.token);
      if (remember) await rememberThisDevice(code);
      setToken(r.token);
      setOtpSentTo(null);
    });
  };

  const afterPass = async () => {
    await qc.invalidateQueries({ queryKey: ['guest-wifi', 'me', code] });
    await connect();
  };

  const startTrial = () =>
    void run('trial', async () => {
      await guestApi.trial(code);
      await afterPass();
    });

  const buy = (planId: number, method: PayMethod) =>
    void run(`buy-${planId}`, async () => {
      const r = await guestApi.buy(code, planId, method);
      window.location.href = r.redirectUrl;
    });

  const subscribe = (planId: number, method: PayMethod) =>
    void run(`sub-${planId}`, async () => {
      const r = await guestApi.subscribe(code, planId, method);
      window.location.href = r.redirectUrl;
    });

  const redeem = (e: FormEvent) => {
    e.preventDefault();
    if (voucher.trim().length < 4) {
      setError(t('marketing.guestWifi.badVoucher', 'Enter the code printed on your card'));
      return;
    }
    void run('voucher', async () => {
      await guestApi.voucher(code, voucher);
      setVoucher('');
      await afterPass();
    });
  };

  const signOut = () => {
    guestToken.clear(code);
    deviceStore.clear();
    setToken(null);
    qc.removeQueries({ queryKey: ['guest-wifi', 'me', code] });
  };

  if (info.isLoading) {
    return (
      <div className={shell}>
        <div className={card}>
          <p className="flex items-center gap-2 text-sm text-white/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('marketing.guestWifi.loading', 'Loading…')}
          </p>
        </div>
      </div>
    );
  }

  if (info.isError || !info.data) {
    return (
      <div className={shell}>
        <div className={card}>
          <div className="flex items-center gap-3">
            <WifiOff className="h-6 w-6 text-white/70" />
            <h1 className="text-xl font-semibold">
              {t('marketing.guestWifi.unknown', 'This Wi-Fi spot was not found')}
            </h1>
          </div>
          {info.error instanceof Error ? (
            <p className="text-sm text-white/60">{info.error.message}</p>
          ) : null}
          <button type="button" className={ghost} onClick={() => info.refetch()}>
            {t('marketing.guestWifi.retry', 'Try again')}
          </button>
        </div>
      </div>
    );
  }

  const i = info.data;
  const closedText =
    i.closedReason === 'schedule'
      ? t('marketing.guestWifi.closedSchedule', 'Guest Wi-Fi is closed at this hour.')
      : i.closedReason === 'full'
        ? t(
            'marketing.guestWifi.closedFull',
            'All guest places are taken. Try again in a few minutes.',
          )
        : t('marketing.guestWifi.closed', 'Guest Wi-Fi is not available here right now.');
  const pass = me.data?.active ?? null;
  const resendLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const experience = i.experience ?? null;
  const brand = brandStyles(experience?.branding);

  return (
    <div className={shell} style={brand.shell}>
      <div className={card} style={brand.card}>
        <BrandHeader branding={experience?.branding} />
        <header className="space-y-1">
          <div className="flex items-center gap-2 text-xs tracking-wide text-white/50 uppercase">
            <Wifi className="h-3.5 w-3.5" />
            {i.ssid}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {i.title || t('marketing.guestWifi.title', 'Free Wi-Fi')}
          </h1>
          <p className="text-sm text-white/55">{i.spotName}</p>
          {experience?.reviewsEnabled ? <RatingBadge rating={experience.rating} /> : null}
        </header>

        {payment === 'failed' || payment === 'cancelled' ? (
          <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            {payment === 'failed'
              ? t(
                  'marketing.guestPay.payFailed',
                  'The payment did not go through. You were not charged.',
                )
              : t('marketing.guestPay.payCancelled', 'You cancelled the payment.')}
          </p>
        ) : null}
        {payment === 'ok' && (pass || me.data?.subscription) ? (
          <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
            {t('marketing.guestWifi.payOk', 'Payment received. Connecting you now…')}
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </p>
        ) : null}

        {!i.open && !pass ? (
          <p className="text-sm text-white/70">{closedText}</p>
        ) : !token && silentSignIn ? (
          <p className="flex items-center gap-2 text-sm text-white/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('marketing.guestExperience.signingIn', 'Signing you in…')}
          </p>
        ) : !token ? (
          otpSentTo ? (
            <form onSubmit={verify} noValidate className="space-y-3">
              <p className="text-sm text-white/70">
                {t('marketing.guestWifi.otpSent', 'We sent a 6-digit code to {phone}.', {
                  phone: otpSentTo,
                })}
              </p>
              <input
                className={`${input} text-center font-mono tracking-[0.5em]`}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                aria-label={t('marketing.guestWifi.otpLabel', 'SMS code')}
              />
              <RememberToggle checked={remember} onChange={setRemember} />
              <button type="submit" className={primary} disabled={busy !== null}>
                {busy === 'verify' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t('marketing.guestWifi.verify', 'Continue')}
              </button>
              <div className="flex justify-between text-xs text-white/50">
                <button type="button" className="underline" onClick={() => setOtpSentTo(null)}>
                  {t('marketing.guestWifi.changePhone', 'Change number')}
                </button>
                <button
                  type="button"
                  className="underline disabled:no-underline disabled:opacity-60"
                  disabled={resendLeft > 0 || busy !== null}
                  onClick={() => sendOtp()}
                >
                  {resendLeft > 0
                    ? t('marketing.guestWifi.resendIn', 'Resend in {s}s', { s: String(resendLeft) })
                    : t('marketing.guestWifi.resend', 'Resend code')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={sendOtp} noValidate className="space-y-3">
              <label htmlFor="gw-phone" className="block text-sm text-white/70">
                {t('marketing.guestWifi.phoneLabel', 'Your mobile number')}
              </label>
              <div className="relative">
                <Smartphone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="gw-phone"
                  className={`${input} pl-11`}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <button type="submit" className={primary} disabled={busy !== null}>
                {busy === 'otp' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t('marketing.guestWifi.sendCode', 'Send me a code')}
              </button>
              {i.trialMinutes > 0 ? (
                <p className="text-center text-xs text-white/50">
                  {t('marketing.guestWifi.trialHint', 'First {n} minutes every day are free.', {
                    n: String(i.trialMinutes),
                  })}
                </p>
              ) : null}
            </form>
          )
        ) : me.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-white/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('marketing.guestWifi.loading', 'Loading…')}
          </p>
        ) : pass ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-white/50">
                {pass.kind === 'trial'
                  ? t('marketing.guestWifi.trialPass', 'Free trial')
                  : (pass.planName ?? t('marketing.guestWifi.pass', 'Your pass'))}
              </p>
              <p className="mt-1 flex items-center gap-2 font-mono text-3xl font-semibold tabular-nums">
                <Clock className="h-6 w-6 text-white/50" />
                {clock(left)}
              </p>
              {pass.dataLimitMb ? (
                <p className="mt-1 text-xs text-white/50">
                  {t('marketing.guestWifi.dataUsed', '{used} of {cap} MB used', {
                    used: String(pass.usedMb),
                    cap: String(pass.dataLimitMb),
                  })}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className={primary}
              disabled={busy !== null}
              onClick={() => void connect()}
            >
              {busy === 'connect' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              {t('marketing.guestWifi.connect', 'Go online')}
            </button>
          </div>
        ) : (
          <IdentityGate code={code} mode={experience?.identityMode ?? 'phone_only'}>
            <div className="space-y-5">
              <WatchAdCard
                code={code}
                enabled={!!experience?.adsEnabled}
                disabled={busy !== null}
                onPass={afterPass}
              />
              {i.trialMinutes > 0 && me.data?.trialAvailable ? (
                <button
                  type="button"
                  className={primary}
                  disabled={busy !== null}
                  onClick={startTrial}
                >
                  {busy === 'trial' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="h-4 w-4" />
                  )}
                  {t('marketing.guestWifi.startTrial', 'Start {n} free minutes', {
                    n: String(i.trialMinutes),
                  })}
                </button>
              ) : null}

              <GuestPaySection
                info={i}
                subscription={me.data?.subscription}
                busy={busy}
                onBuy={buy}
                onSubscribe={subscribe}
                onConnect={() => void connect()}
              />

              <form onSubmit={redeem} noValidate className="space-y-2">
                <label htmlFor="gw-voucher" className="block text-sm font-medium text-white/80">
                  {t('marketing.guestWifi.haveVoucher', 'Have a voucher card?')}
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Ticket className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      id="gw-voucher"
                      className={`${input} pl-11 font-mono uppercase`}
                      autoCapitalize="characters"
                      value={voucher}
                      onChange={(e) => setVoucher(e.target.value)}
                    />
                  </div>
                  <button type="submit" className={ghost} disabled={busy !== null}>
                    {busy === 'voucher' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {t('marketing.guestWifi.use', 'Use')}
                  </button>
                </div>
              </form>
            </div>
          </IdentityGate>
        )}

        {token && me.data ? (
          <GuestExtras code={code} reviewsEnabled={!!experience?.reviewsEnabled} />
        ) : null}

        {token && me.data ? (
          <p className="flex items-center justify-between text-xs text-white/40">
            <span className="font-mono">{me.data.phone}</span>
            <button type="button" className="underline" onClick={signOut}>
              {t('marketing.guestWifi.signOut', 'Not you?')}
            </button>
          </p>
        ) : null}
        <TermsNote branding={experience?.branding} />
      </div>
    </div>
  );
}
