'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Loader2, Wallet, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from '@/i18n/locale-context';
import type { ActiveSubscription, PortalInfo } from '../api';
import {
  availableMethods,
  daysLeft,
  METHOD_LABEL,
  methodMemory,
  pickMethod,
  priceTrend,
  type PayMethod,
} from '../payments';

const row =
  'flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left transition-colors hover:bg-white/10 disabled:opacity-50';

function taka(cents: number) {
  return `৳${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

type T = ReturnType<typeof useTranslations>;

function minutesText(t: T, minutes: number) {
  if (minutes % 1440 === 0)
    return t('marketing.guestWifi.days', '{n} day', { n: String(minutes / 1440) });
  if (minutes % 60 === 0)
    return t('marketing.guestWifi.hours', '{n} hour', { n: String(minutes / 60) });
  return t('marketing.guestWifi.minutes', '{n} min', { n: String(minutes) });
}

/**
 * Wallet picker, passes at today's price, monthly subscriptions, and the
 * running subscription with its "go online" button.
 */
export function GuestPaySection({
  info,
  subscription,
  busy,
  onBuy,
  onSubscribe,
  onConnect,
}: {
  info: PortalInfo;
  subscription: ActiveSubscription | null | undefined;
  busy: string | null;
  onBuy: (planId: number, method: PayMethod) => void;
  onSubscribe: (planId: number, method: PayMethod) => void;
  onConnect: () => void;
}) {
  const t = useTranslations();
  const methods = availableMethods(info);
  const [method, setMethod] = useState<PayMethod | null>(null);
  const methodsKey = methods.join(',');

  useEffect(() => {
    setMethod(
      pickMethod(methodsKey ? (methodsKey.split(',') as PayMethod[]) : [], methodMemory.load()),
    );
  }, [methodsKey]);

  const choose = (m: PayMethod) => {
    setMethod(m);
    methodMemory.save(m);
  };

  const subPlans = info.subscriptionPlans ?? [];
  const priceOf = (planId: number) => info.prices?.find((p) => p.planId === planId);

  return (
    <div className="space-y-5">
      {subscription ? (
        <div className="space-y-3 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-100">
            <CalendarDays className="h-4 w-4" />
            {subscription.planName ?? t('marketing.guestPay.subscription', 'Monthly pass')}
          </p>
          <p className="text-xs text-emerald-100/75">
            {t(
              'marketing.guestPay.subscriptionLeft',
              '{n} days left. Works at every hotspot of this network.',
              { n: String(daysLeft(subscription.secondsLeft)) },
            )}
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={onConnect}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy === 'connect' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {t('marketing.guestWifi.connect', 'Go online')}
          </button>
        </div>
      ) : null}

      {methods.length > 0 && method ? (
        <>
          {methods.length > 1 ? (
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Wallet className="h-4 w-4" />
                {t('marketing.guestPay.payWith', 'Pay with')}
              </p>
              <div role="radiogroup" className="grid grid-cols-3 gap-2">
                {methods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={method === m}
                    onClick={() => choose(m)}
                    className={cn(
                      'h-11 rounded-xl border text-sm font-medium transition-colors',
                      method === m
                        ? 'border-white bg-white text-slate-900'
                        : 'border-white/15 text-white/80 hover:bg-white/5',
                    )}
                  >
                    {METHOD_LABEL[m]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {info.plans.length > 0 && !subscription ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-white/80">
                {t('marketing.guestPay.buyPass', 'Buy a pass with {method}', {
                  method: METHOD_LABEL[method],
                })}
              </p>
              <ul className="grid gap-2">
                {info.plans.map((p) => {
                  const price = priceOf(p.id);
                  const trend = priceTrend(price);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => onBuy(p.id, method)}
                        className={row}
                      >
                        <span>
                          <span className="block text-sm font-medium">{p.name}</span>
                          <span className="block text-xs text-white/50">
                            {minutesText(t, p.durationMinutes)}
                            {p.dataLimitMb ? ` · ${p.dataLimitMb} MB` : ''}
                          </span>
                          {trend ? (
                            <span
                              className={cn(
                                'mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium',
                                trend === 'peak'
                                  ? 'bg-amber-400/15 text-amber-200'
                                  : 'bg-emerald-400/15 text-emerald-200',
                              )}
                            >
                              {trend === 'peak'
                                ? t('marketing.guestPay.peak', 'Busy-hour price')
                                : t('marketing.guestPay.offpeak', 'Quiet-hour discount')}
                            </span>
                          ) : null}
                        </span>
                        <span className="flex flex-col items-end">
                          <span className="flex items-center gap-2 font-mono text-base font-semibold">
                            {busy === `buy-${p.id}` ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : null}
                            {taka(p.priceCents)}
                          </span>
                          {trend && price ? (
                            <span className="font-mono text-xs text-white/40 line-through">
                              {taka(price.basePriceCents)}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {subPlans.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-white/80">
                {subscription
                  ? t('marketing.guestPay.renew', 'Add more days')
                  : t('marketing.guestPay.subscribeTitle', 'Monthly pass for every hotspot')}
              </p>
              <ul className="grid gap-2">
                {subPlans.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => onSubscribe(p.id, method)}
                      className={row}
                    >
                      <span>
                        <span className="block text-sm font-medium">{p.name}</span>
                        <span className="block text-xs text-white/50">
                          {t('marketing.guestPay.days', '{n} days, any hotspot', {
                            n: String(p.days),
                          })}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 font-mono text-base font-semibold">
                        {busy === `sub-${p.id}` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        {taka(p.priceCents)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
