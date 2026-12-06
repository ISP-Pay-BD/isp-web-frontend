'use client';

import { Star, Wifi } from 'lucide-react';
import { useLocale } from '@/i18n/locale-context';
import {
  brandStyles,
  safeHttpUrl,
  type Branding,
} from '@/features/marketing/guest-wifi/experience/branding';

/** Live, scaled-down copy of the captive page with the branding applied. */
export function BrandingPreview({
  branding,
  title,
  spotName,
}: {
  branding: Branding;
  title: string;
  spotName: string;
}) {
  const { t } = useLocale();
  const { shell, card } = brandStyles(branding);
  const logo = safeHttpUrl(branding.logoUrl);
  return (
    <div
      aria-label={t('admin.guestExperience.branding.preview', 'Preview')}
      className="bg-landing-bg mx-auto flex min-h-[460px] w-full max-w-[300px] flex-col items-center justify-center overflow-hidden rounded-[28px] border-4 border-slate-800 px-3 py-6 text-white shadow-xl"
      style={shell}
    >
      <div
        className="w-full space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md"
        style={card}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- tenant-hosted logo preview
          <img src={logo} alt="" className="h-9 w-auto max-w-[140px] object-contain" />
        ) : null}
        {branding.welcomeText ? (
          <p className="text-xs whitespace-pre-line text-white/75">{branding.welcomeText}</p>
        ) : null}
        <div className="space-y-0.5">
          <p className="flex items-center gap-1.5 text-[10px] tracking-wide text-white/50 uppercase">
            <Wifi className="h-3 w-3" />
            {t('admin.guestExperience.branding.previewSsid', 'Guest Wi-Fi')}
          </p>
          <p className="text-lg font-semibold">{title}</p>
          <p className="text-xs text-white/55">{spotName}</p>
          <p className="flex items-center gap-1 text-[10px] text-white/60">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" /> 4.6
          </p>
        </div>
        <div className="h-10 rounded-xl border border-white/15 bg-white/5" />
        <div className="flex h-10 items-center justify-center rounded-xl bg-[var(--gw-primary,#ffffff)] text-xs font-semibold text-[var(--gw-primary-fg,#0f172a)]">
          {t('admin.guestExperience.branding.previewButton', 'Send me a code')}
        </div>
        {branding.termsText ? (
          <p className="text-[10px] text-white/45 underline">
            {t('admin.guestExperience.branding.previewTerms', 'Terms of use')}
          </p>
        ) : null}
      </div>
    </div>
  );
}
