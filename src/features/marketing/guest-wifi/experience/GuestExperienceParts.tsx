'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Loader2, MonitorSmartphone, PlayCircle, Star, X } from 'lucide-react';
import { useTranslations } from '@/i18n/locale-context';
import { guestToken } from '../api';
import {
  adSecondsLeft,
  nidDigits,
  nidMatchesDob,
  ratingText,
  safeHttpUrl,
  validFullName,
  type Branding,
  type IdentityMode,
} from './branding';
import { deviceStore, experienceApi, type AdView, type RatingSummary } from './api';

const input =
  'h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 text-base text-white placeholder:text-white/35 outline-none transition-colors focus:border-white/40';
const primary =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--gw-primary,#ffffff)] px-4 text-sm font-semibold text-[var(--gw-primary-fg,#0f172a)] transition-opacity hover:opacity-90 disabled:opacity-50';
const ghost =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm text-white/85 transition-colors hover:bg-white/5 disabled:opacity-50';
const box = 'space-y-3 rounded-xl border border-white/10 bg-white/5 p-4';

function errText(e: unknown, fallback: string) {
  return e instanceof Error && e.message ? e.message : fallback;
}

// ── header bits ────────────────────────────────────────────────────────

export function BrandHeader({ branding }: { branding: Branding | null | undefined }) {
  const logo = safeHttpUrl(branding?.logoUrl);
  if (!logo && !branding?.welcomeText) return null;
  return (
    <div className="space-y-2">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- tenant-hosted logo on any domain
        <img src={logo} alt="" className="h-12 w-auto max-w-[180px] object-contain" />
      ) : null}
      {branding?.welcomeText ? (
        <p className="text-sm whitespace-pre-line text-white/75">{branding.welcomeText}</p>
      ) : null}
    </div>
  );
}

export function RatingBadge({ rating }: { rating: RatingSummary | null | undefined }) {
  const t = useTranslations();
  if (!rating || rating.count === 0) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-white/60">
      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
      <span className="font-medium text-white/85">{ratingText(rating.average)}</span>
      {t('marketing.guestExperience.ratingCount', '({n} ratings)', { n: String(rating.count) })}
    </p>
  );
}

export function TermsNote({ branding }: { branding: Branding | null | undefined }) {
  const t = useTranslations();
  if (!branding?.termsText) return null;
  return (
    <details className="text-xs text-white/50">
      <summary className="cursor-pointer underline">
        {t('marketing.guestExperience.terms', 'Terms of use')}
      </summary>
      <p className="mt-2 whitespace-pre-line">{branding.termsText}</p>
    </details>
  );
}

export function RememberToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const t = useTranslations();
  return (
    <label className="flex items-center gap-2 text-xs text-white/65">
      <input
        type="checkbox"
        className="h-4 w-4 accent-white"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {t('marketing.guestExperience.rememberMe', 'Remember this device')}
    </label>
  );
}

// ── silent sign-in ─────────────────────────────────────────────────────

/** Signs a remembered device in without an OTP, once per page load. */
export function useSilentSignIn(
  code: string,
  token: string | null,
  onToken: (token: string) => void,
) {
  const tried = useRef(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (tried.current || token || guestToken.get(code)) return;
    const tokens = deviceStore.list().map((d) => d.token);
    if (tokens.length === 0) return;
    tried.current = true;
    setBusy(true);
    experienceApi
      .autoLogin(code, tokens)
      .then((r) => {
        guestToken.set(code, r.token);
        onToken(r.token);
      })
      .catch(() => {
        // not remembered for this ISP: the guest uses the OTP form
      })
      .finally(() => setBusy(false));
  }, [code, token, onToken]);
  return busy;
}

// ── watch an ad ────────────────────────────────────────────────────────

export function WatchAdCard({
  code,
  enabled,
  disabled,
  onPass,
}: {
  code: string;
  enabled: boolean;
  disabled: boolean;
  onPass: () => Promise<void> | void;
}) {
  const t = useTranslations();
  const next = useQuery({
    queryKey: ['guest-wifi', 'ad-next', code],
    queryFn: () => experienceApi.nextAd(code),
    enabled,
    retry: false,
  });
  const [view, setView] = useState<AdView | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = t('marketing.guestWifi.failed', 'Something went wrong. Try again.');

  useEffect(() => {
    if (!view) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [view]);

  if (!enabled || !next.data) return null;
  const offer = next.data;
  const left = view ? adSecondsLeft(startedAt, now, view.ad.watchSeconds) : offer.watchSeconds;

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const v = await experienceApi.startAd(code);
      const at = Date.now();
      setStartedAt(at);
      setNow(at);
      setView(v);
    } catch (e) {
      setError(errText(e, failed));
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    if (!view) return;
    setBusy(true);
    setError(null);
    try {
      await experienceApi.completeAd(code, view.viewToken);
      setView(null);
      await next.refetch();
      await onPass();
    } catch (e) {
      setError(errText(e, failed));
    } finally {
      setBusy(false);
    }
  };

  const media = view ? safeHttpUrl(view.ad.mediaUrl) : null;
  const click = view ? safeHttpUrl(view.ad.clickUrl) : null;

  return (
    <div className={box}>
      {view ? (
        <>
          <p className="text-sm font-medium text-white/85">{view.ad.title}</p>
          {media ? (
            view.ad.mediaKind === 'video' ? (
              <video
                src={media}
                autoPlay
                muted
                playsInline
                loop
                className="aspect-video w-full rounded-lg bg-black object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- advertiser-hosted media
              <img src={media} alt={view.ad.title} className="w-full rounded-lg object-contain" />
            )
          ) : null}
          {click ? (
            <a
              href={click}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="block text-center text-xs text-white/60 underline"
              onClick={() => void experienceApi.clickAd(code, view.viewToken).catch(() => {})}
            >
              {t('marketing.guestExperience.adLearnMore', 'Learn more')}
            </a>
          ) : null}
          <button
            type="button"
            className={primary}
            disabled={left > 0 || busy}
            onClick={() => void claim()}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {left > 0
              ? t('marketing.guestExperience.adWait', 'Free minutes in {s}s', { s: String(left) })
              : t('marketing.guestExperience.adClaim', 'Get {n} free minutes', {
                  n: String(view.ad.freeMinutes),
                })}
          </button>
        </>
      ) : (
        <button
          type="button"
          className={ghost}
          disabled={disabled || busy}
          onClick={() => void start()}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
          {t('marketing.guestExperience.adWatch', 'Watch a {s}s ad for {n} free minutes', {
            s: String(offer.watchSeconds),
            n: String(offer.freeMinutes),
          })}
        </button>
      )}
      {error ? <p className="text-xs text-red-200">{error}</p> : null}
    </div>
  );
}

// ── identity ───────────────────────────────────────────────────────────

/** Shows the identity form until the tenant's check is done, then `children`. */
export function IdentityGate({
  code,
  mode,
  children,
}: {
  code: string;
  mode: IdentityMode;
  children: ReactNode;
}) {
  const t = useTranslations();
  const qc = useQueryClient();
  const status = useQuery({
    queryKey: ['guest-wifi', 'identity', code],
    queryFn: () => experienceApi.identity(code),
    enabled: mode !== 'phone_only',
    retry: false,
  });
  const [name, setName] = useState('');
  const [nid, setNid] = useState('');
  const [dob, setDob] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (mode === 'phone_only') return <>{children}</>;
  if (status.isLoading) {
    return (
      <p className="flex items-center gap-2 text-sm text-white/60">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('marketing.guestWifi.loading', 'Loading…')}
      </p>
    );
  }
  if (status.data && !status.data.required) return <>{children}</>;

  const needNid = mode === 'phone_and_nid';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needNid) {
      const digits = nidDigits(nid);
      if (!digits) {
        setError(t('marketing.guestExperience.badNid', 'NID must be 10, 13 or 17 digits'));
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        setError(t('marketing.guestExperience.badDob', 'Enter your date of birth'));
        return;
      }
      if (!nidMatchesDob(digits, dob)) {
        setError(
          t(
            'marketing.guestExperience.nidDobMismatch',
            'The NID number and date of birth do not match',
          ),
        );
        return;
      }
    } else if (!validFullName(name)) {
      setError(t('marketing.guestExperience.badName', 'Enter your full name in letters'));
      return;
    }
    setBusy(true);
    try {
      await experienceApi.submitIdentity(
        code,
        needNid
          ? { nid: nidDigits(nid) ?? '', dob, fullName: name || undefined }
          : { fullName: name },
      );
      await qc.invalidateQueries({ queryKey: ['guest-wifi', 'identity', code] });
    } catch (err) {
      setError(errText(err, t('marketing.guestWifi.failed', 'Something went wrong. Try again.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <p className="flex items-center gap-2 text-sm font-medium text-white/85">
        <BadgeCheck className="h-4 w-4" />
        {needNid
          ? t('marketing.guestExperience.nidTitle', 'Confirm your NID to go online')
          : t('marketing.guestExperience.nameTitle', 'Enter your full name to go online')}
      </p>
      {needNid ? (
        <>
          <input
            className={`${input} font-mono`}
            inputMode="numeric"
            placeholder={t('marketing.guestExperience.nidPlaceholder', 'NID number')}
            aria-label={t('marketing.guestExperience.nidPlaceholder', 'NID number')}
            value={nid}
            onChange={(e) => setNid(e.target.value.replace(/[^\d\s-]/g, ''))}
          />
          <label className="block space-y-1 text-xs text-white/60">
            <span>{t('marketing.guestExperience.dob', 'Date of birth')}</span>
            <input
              type="date"
              className={input}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </label>
        </>
      ) : (
        <input
          className={input}
          autoComplete="name"
          placeholder={t('marketing.guestExperience.namePlaceholder', 'Full name')}
          aria-label={t('marketing.guestExperience.namePlaceholder', 'Full name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      {error ? <p className="text-xs text-red-200">{error}</p> : null}
      <button type="submit" className={primary} disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {t('marketing.guestExperience.confirm', 'Confirm')}
      </button>
      {needNid ? (
        <p className="text-center text-[11px] text-white/40">
          {t('marketing.guestExperience.nidPrivacy', 'We keep only the last 4 digits of your NID.')}
        </p>
      ) : null}
    </form>
  );
}

// ── after sign-in: rate the spot, remembered devices ───────────────────

function Stars({ value, onPick }: { value: number; onPick: (n: number) => void }) {
  const t = useTranslations();
  return (
    <div className="flex gap-1" role="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={t('marketing.guestExperience.starN', '{n} stars', { n: String(n) })}
          onClick={() => onPick(n)}
          className="p-1"
        >
          <Star
            className={`h-6 w-6 ${n <= value ? 'fill-amber-300 text-amber-300' : 'text-white/30'}`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewPrompt({ code }: { code: string }) {
  const t = useTranslations();
  const pending = useQuery({
    queryKey: ['guest-wifi', 'reviews-pending', code],
    queryFn: () => experienceApi.pendingReviews(code),
    retry: false,
  });
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <p className="text-center text-xs text-emerald-200">
        {t('marketing.guestExperience.thanks', 'Thanks for your rating!')}
      </p>
    );
  }
  const pass = pending.data?.[0];
  if (!pass) return null;

  const send = async () => {
    if (rating < 1) {
      setError(t('marketing.guestExperience.pickStars', 'Tap the stars to rate'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await experienceApi.review(code, pass.purchaseId, rating, comment);
      setDone(true);
      void pending.refetch();
    } catch (e) {
      setError(errText(e, t('marketing.guestWifi.failed', 'Something went wrong. Try again.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={box}>
      <p className="text-sm text-white/80">
        {t('marketing.guestExperience.rateTitle', 'How was the Wi-Fi at {spot}?', {
          spot: pass.spotName ?? '',
        })}
      </p>
      <Stars value={rating} onPick={setRating} />
      <textarea
        className="min-h-[72px] w-full rounded-xl border border-white/15 bg-white/5 p-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-white/40"
        maxLength={500}
        placeholder={t(
          'marketing.guestExperience.commentPlaceholder',
          'Anything to add? (optional)',
        )}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {error ? <p className="text-xs text-red-200">{error}</p> : null}
      <button type="button" className={ghost} disabled={busy} onClick={() => void send()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {t('marketing.guestExperience.sendRating', 'Send rating')}
      </button>
    </div>
  );
}

function RememberedDevices({ code }: { code: string }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const devices = useQuery({
    queryKey: ['guest-wifi', 'devices', code],
    queryFn: () => experienceApi.devices(code),
    enabled: open,
    retry: false,
  });
  const mine = new Set(deviceStore.list().map((d) => d.id));

  const forget = async (id: number) => {
    try {
      await experienceApi.forgetDevice(code, id);
    } catch {
      // already gone
    }
    deviceStore.removeId(id);
    await devices.refetch();
  };

  return (
    <div className="text-xs text-white/50">
      <button
        type="button"
        className="flex items-center gap-1.5 underline"
        onClick={() => setOpen((o) => !o)}
      >
        <MonitorSmartphone className="h-3.5 w-3.5" />
        {t('marketing.guestExperience.devices', 'Remembered devices')}
      </button>
      {open ? (
        <ul className="mt-2 space-y-1.5">
          {devices.isLoading ? (
            <li>{t('marketing.guestWifi.loading', 'Loading…')}</li>
          ) : (devices.data ?? []).length === 0 ? (
            <li>{t('marketing.guestExperience.noDevices', 'No device is remembered.')}</li>
          ) : (
            (devices.data ?? []).map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2"
              >
                <span>
                  {d.label ?? t('marketing.guestExperience.device', 'Device')}
                  {mine.has(d.id) ? (
                    <span className="ml-1.5 text-white/35">
                      {t('marketing.guestExperience.thisDevice', '(this device)')}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  aria-label={t('marketing.guestExperience.forget', 'Forget')}
                  className="rounded p-1 hover:bg-white/10"
                  onClick={() => void forget(d.id)}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function GuestExtras({ code, reviewsEnabled }: { code: string; reviewsEnabled: boolean }) {
  return (
    <div className="space-y-3">
      {reviewsEnabled ? <ReviewPrompt code={code} /> : null}
      <RememberedDevices code={code} />
    </div>
  );
}
