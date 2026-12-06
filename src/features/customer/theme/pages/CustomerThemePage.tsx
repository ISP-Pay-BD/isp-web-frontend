'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Check, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { CustomerPageShell } from '@/features/customer/shared';
import { THEME_PRESETS } from '@/features/admin/theme-studio/presets';
import { useThemeCustomizerStore } from '@/stores/theme-store';
import { useTranslations } from '@/i18n/locale-context';

const noopSubscribe = () => () => {};

/**
 * Theme Studio for customers — PHP `Settings::themeStudio` is device-local ("saved on this device"):
 * colour mode, accent preset, density and motion, all kept in this browser only.
 */
export function CustomerThemePage() {
  const t = useTranslations();
  const { theme, setTheme } = useTheme();
  // next-themes only knows the stored mode after hydration.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { presetId, density, reduceMotion, setPreset, setDensity, setReduceMotion, resetToDefault } = useThemeCustomizerStore();
  const title = t('customer.theme.title', 'Theme Studio');

  const modes = [
    { id: 'light', label: t('customer.theme.light', 'Light'), icon: Sun },
    { id: 'dark', label: t('customer.theme.dark', 'Dark'), icon: Moon },
    { id: 'system', label: t('customer.theme.system', 'System'), icon: Monitor },
  ] as const;

  return (
    <CustomerPageShell
      title={title}
      subtitle={t('customer.theme.subtitle', 'Colours, density and motion — saved on this device only.')}
      breadcrumbs={[{ label: t('customer.common.crumb', 'Customer'), href: '/customer/dashboard' }, { label: title }]}
      actions={
        <Button variant="outline" className="h-11 gap-2" onClick={() => resetToDefault()}>
          <RotateCcw className="h-4 w-4" /> {t('customer.theme.reset', 'Reset')}
        </Button>
      }
    >
      <div className="max-w-3xl space-y-6">
        <Card className="space-y-3 p-5">
          <h2 className="text-foreground font-semibold">{t('customer.theme.mode', 'Colour mode')}</h2>
          <div className="grid grid-cols-3 gap-3">
            {modes.map((m) => {
              const active = mounted && theme === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(m.id)}
                  className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors ${
                    active ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-foreground font-semibold">{t('customer.theme.accent', 'Accent colour')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {THEME_PRESETS.map((p) => {
              const active = mounted && presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreset(p.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${
                    active ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'
                  }`}
                >
                  <span className="h-8 w-8 shrink-0 rounded-lg" style={{ backgroundColor: p.primary }} aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  {active ? <Check className="text-primary h-4 w-4" /> : null}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="theme-compact" className="font-semibold">
                {t('customer.theme.compact', 'Compact layout')}
              </Label>
              <p className="text-muted-foreground text-sm">{t('customer.theme.compactHint', 'Fit more on the screen with tighter spacing.')}</p>
            </div>
            <Switch
              id="theme-compact"
              checked={mounted && density === 'compact'}
              onCheckedChange={(on: boolean) => setDensity(on ? 'compact' : 'comfortable')}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="theme-motion" className="font-semibold">
                {t('customer.theme.motion', 'Reduce motion')}
              </Label>
              <p className="text-muted-foreground text-sm">{t('customer.theme.motionHint', 'Turn off animations.')}</p>
            </div>
            <Switch id="theme-motion" checked={mounted && reduceMotion} onCheckedChange={(on: boolean) => setReduceMotion(on)} />
          </div>
        </Card>
      </div>
    </CustomerPageShell>
  );
}
