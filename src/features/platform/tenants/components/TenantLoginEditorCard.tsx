'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useTranslations } from '@/i18n/locale-context';

export interface TenantLoginConfig {
  use_default: boolean;
  artwork_style: 'globe' | 'topology' | 'minimal';
  headline: string;
  highlight_word: string;
  subtitle: string;
  login_heading: string;
  login_subheading: string;
  features: { icon: string; text: string }[];
  trust_items: { value: string; label: string }[];
}

export const DEFAULT_TENANT_LOGIN_CONFIG: TenantLoginConfig = {
  use_default: true,
  artwork_style: 'globe',
  headline: '',
  highlight_word: '',
  subtitle: '',
  login_heading: '',
  login_subheading: '',
  features: [],
  trust_items: [],
};

export function parseTenantLoginConfig(raw: Record<string, unknown> | null | undefined): TenantLoginConfig {
  if (!raw) return DEFAULT_TENANT_LOGIN_CONFIG;
  const s = (k: string) => (typeof raw[k] === 'string' ? (raw[k] as string) : '');
  const art = s('artwork_style') || s('artworkStyle');
  const featuresRaw = Array.isArray(raw.features) ? raw.features : [];
  const trustRaw = Array.isArray(raw.trust_items ?? raw.trustItems) ? (raw.trust_items ?? raw.trustItems) : [];
  return {
    use_default: Boolean(raw.use_default ?? raw.useDefault ?? true),
    artwork_style: art === 'topology' || art === 'minimal' ? art : 'globe',
    headline: s('headline'),
    highlight_word: s('highlight_word') || s('highlightWord'),
    subtitle: s('subtitle'),
    login_heading: s('login_heading') || s('loginHeading'),
    login_subheading: s('login_subheading') || s('loginSubheading'),
    features: featuresRaw.slice(0, 5).map((f) => ({
      icon: typeof (f as Record<string, unknown>)?.icon === 'string' ? String((f as Record<string, unknown>).icon) : 'check',
      text: typeof (f as Record<string, unknown>)?.text === 'string' ? String((f as Record<string, unknown>).text) : '',
    })),
    trust_items: (trustRaw as Record<string, unknown>[]).slice(0, 3).map((ti) => ({
      value: typeof ti?.value === 'string' ? ti.value : '',
      label: typeof ti?.label === 'string' ? ti.label : '',
    })),
  };
}

export function TenantLoginEditorCard({
  value,
  onChange,
  companyName,
  primaryColor,
}: {
  value: TenantLoginConfig;
  onChange: (next: TenantLoginConfig) => void;
  companyName: string;
  primaryColor: string;
}) {
  const t = useTranslations();

  const update = (patch: Partial<TenantLoginConfig>) => onChange({ ...value, ...patch });

  return (
    <Card className="border-border/60" interactive={false}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{t('platform.tenants.form.loginEditor', 'Portal Login Page')}</CardTitle>
        <div className="flex items-center gap-2 text-xs">
          <span>{t('platform.tenants.form.useDefaultLogin', 'Use platform default')}</span>
          <Switch checked={value.use_default} onCheckedChange={(v) => update({ use_default: v })} />
        </div>
      </CardHeader>
      {!value.use_default ? (
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t('platform.tenants.form.artworkStyle', 'Left artwork style')}</Label>
              <select
                value={value.artwork_style}
                onChange={(e) => update({ artwork_style: e.target.value as TenantLoginConfig['artwork_style'] })}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="globe">{t('platform.tenants.form.artGlobe', 'Globe')}</option>
                <option value="topology">{t('platform.tenants.form.artTopology', 'Network Topology')}</option>
                <option value="minimal">{t('platform.tenants.form.artMinimal', 'Minimal')}</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('platform.tenants.form.headline', 'Headline')}</Label>
                <Input value={value.headline} onChange={(e) => update({ headline: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('platform.tenants.form.highlightWord', 'Highlighted phrase')}</Label>
                <Input value={value.highlight_word} onChange={(e) => update({ highlight_word: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.tenants.form.loginSubtitle', 'Subtitle')}</Label>
              <Textarea rows={2} value={value.subtitle} onChange={(e) => update({ subtitle: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('platform.tenants.form.cardHeading', 'Card heading')}</Label>
                <Input value={value.login_heading} onChange={(e) => update({ login_heading: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('platform.tenants.form.cardSubheading', 'Card subheading')}</Label>
                <Input value={value.login_subheading} onChange={(e) => update({ login_subheading: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t('platform.tenants.form.featureBullets', 'Feature bullets (max 5)')}</Label>
                {value.features.length < 5 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => update({ features: [...value.features, { icon: 'check', text: '' }] })}
                  >
                    <Plus className="mr-1 h-3 w-3" /> {t('common.add', 'Add')}
                  </Button>
                ) : null}
              </div>
              {value.features.map((f, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={f.icon}
                    onChange={(e) => {
                      const next = [...value.features];
                      next[idx] = { ...f, icon: e.target.value };
                      update({ features: next });
                    }}
                    placeholder="icon"
                    className="w-24 text-xs font-mono"
                  />
                  <Input
                    value={f.text}
                    onChange={(e) => {
                      const next = [...value.features];
                      next[idx] = { ...f, text: e.target.value };
                      update({ features: next });
                    }}
                    placeholder={t('platform.tenants.form.featureText', 'Feature description')}
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-9 w-9 p-0 text-destructive"
                    onClick={() => update({ features: value.features.filter((_, i) => i !== idx) })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t('platform.tenants.form.trustBadges', 'Trust badges (max 3)')}</Label>
                {value.trust_items.length < 3 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => update({ trust_items: [...value.trust_items, { value: '', label: '' }] })}
                  >
                    <Plus className="mr-1 h-3 w-3" /> {t('common.add', 'Add')}
                  </Button>
                ) : null}
              </div>
              {value.trust_items.map((ti, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={ti.value}
                    onChange={(e) => {
                      const next = [...value.trust_items];
                      next[idx] = { ...ti, value: e.target.value };
                      update({ trust_items: next });
                    }}
                    placeholder="99.9%"
                    className="w-24 text-xs font-mono"
                  />
                  <Input
                    value={ti.label}
                    onChange={(e) => {
                      const next = [...value.trust_items];
                      next[idx] = { ...ti, label: e.target.value };
                      update({ trust_items: next });
                    }}
                    placeholder="Uptime"
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-9 w-9 p-0 text-destructive"
                    onClick={() => update({ trust_items: value.trust_items.filter((_, i) => i !== idx) })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-slate-950 text-slate-100 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wider text-slate-400">
                {t('platform.tenants.form.livePreview', 'Live preview')} · {value.artwork_style}
              </div>
              <h3 className="text-lg font-bold">
                {value.headline || companyName || 'ISP Portal'}{' '}
                {value.highlight_word ? (
                  <span style={{ color: primaryColor || '#2563eb' }}>{value.highlight_word}</span>
                ) : null}
              </h3>
              {value.subtitle ? <p className="text-xs text-slate-300">{value.subtitle}</p> : null}
              {value.features.length > 0 ? (
                <ul className="space-y-1 pt-2 text-xs text-slate-300">
                  {value.features.map((f, i) => (
                    <li key={i}>• {f.text || '...'}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="rounded-lg bg-slate-900 border border-slate-800 p-3 space-y-1">
              <div className="text-sm font-semibold">{value.login_heading || 'Sign in'}</div>
              <div className="text-xs text-slate-400">{value.login_subheading || 'Enter your credentials to continue'}</div>
            </div>
            {value.trust_items.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
                {value.trust_items.map((ti, i) => (
                  <div key={i}>
                    <div className="text-xs font-bold" style={{ color: primaryColor || '#2563eb' }}>{ti.value}</div>
                    <div className="text-xs text-slate-400">{ti.label}</div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
}
