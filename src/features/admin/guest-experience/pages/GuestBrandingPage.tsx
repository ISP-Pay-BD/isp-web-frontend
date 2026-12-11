'use client';

import { Can } from '@/lib/permissions';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { fieldErrors } from '@/features/admin/guest-wifi/schemas/guest.schema';
import { useGuestSettings, useGuestSpots } from '@/features/admin/guest-wifi/hooks/useGuestWifi';
import { mergeBranding, normalizeHex } from '@/features/marketing/guest-wifi/experience/branding';
import { BrandingPreview } from '../components/BrandingPreview';
import {
  experienceSchema,
  experienceToForm,
  formToBranding,
  spotBrandingSchema,
  spotBrandingToForm,
  type ExperienceFormValues,
  type SpotBrandingFormValues,
} from '../schemas';
import {
  useClearSpotBranding,
  useExperienceSettings,
  useSaveExperience,
  useSaveSpotBranding,
  useSpotBranding,
} from '../hooks/useGuestExperience';

type LookValues = Pick<
  ExperienceFormValues,
  'logoUrl' | 'primaryColor' | 'backgroundStyle' | 'backgroundValue' | 'welcomeText' | 'termsText'
>;

/** Logo, colour, background, welcome and terms fields shared by tenant and spot forms. */
function LookFields<V extends LookValues>({
  id,
  v,
  setV,
  errors,
  allowInherit,
}: {
  id: string;
  v: V;
  setV: (fn: (p: V) => V) => void;
  errors: Record<string, string>;
  allowInherit: boolean;
}) {
  const { t, te } = useLocale();
  const styles = [
    ...(allowInherit
      ? [{ value: '', label: t('admin.guestExperience.branding.inherit', 'Same as the ISP') }]
      : []),
    { value: 'dark', label: t('admin.guestExperience.branding.bgDark', 'Dark (default)') },
    { value: 'light', label: t('admin.guestExperience.branding.bgLight', 'Light') },
    { value: 'solid', label: t('admin.guestExperience.branding.bgSolid', 'Solid colour') },
    { value: 'gradient', label: t('admin.guestExperience.branding.bgGradient', 'Gradient') },
    { value: 'image', label: t('admin.guestExperience.branding.bgImage', 'Picture') },
  ];
  const err = (k: string) =>
    errors[k] ? <p className="text-destructive text-xs">{te(errors[k])}</p> : null;
  const set = (k: keyof LookValues, value: string) => setV((p) => ({ ...p, [k]: value }));
  const INHERIT = '__inherit__';
  const needsValue = ['solid', 'gradient', 'image'].includes(v.backgroundStyle);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${id}-logo`}>
          {t('admin.guestExperience.branding.logo', 'Logo link')}
        </Label>
        <Input
          id={`${id}-logo`}
          placeholder="https://…/logo.png"
          value={v.logoUrl}
          onChange={(e) => set('logoUrl', e.target.value)}
        />
        {err('logoUrl')}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-color`}>
          {t('admin.guestExperience.branding.color', 'Button colour')}
        </Label>
        <div className="flex gap-2">
          <input
            type="color"
            aria-label={t('admin.guestExperience.branding.color', 'Button colour')}
            className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-1"
            value={normalizeHex(v.primaryColor) ?? '#ffffff'}
            onChange={(e) => set('primaryColor', e.target.value)}
          />
          <Input
            id={`${id}-color`}
            placeholder="#0f766e"
            value={v.primaryColor}
            onChange={(e) => set('primaryColor', e.target.value)}
          />
        </div>
        {err('primaryColor')}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-bg`}>{t('admin.guestExperience.branding.bg', 'Background')}</Label>
        <Select
          value={v.backgroundStyle || INHERIT}
          onValueChange={(x) => set('backgroundStyle', !x || x === INHERIT ? '' : String(x))}
          items={styles.map((s) => ({ value: s.value || INHERIT, label: s.label }))}
        >
          <SelectTrigger id={`${id}-bg`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {styles.map((s) => (
              <SelectItem key={s.value || INHERIT} value={s.value || INHERIT}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {needsValue ? (
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`${id}-bgv`}>
            {v.backgroundStyle === 'image'
              ? t('admin.guestExperience.branding.bgImageUrl', 'Background picture link')
              : v.backgroundStyle === 'gradient'
                ? t('admin.guestExperience.branding.bgGradientTo', 'Gradient end colour')
                : t('admin.guestExperience.branding.bgColor', 'Background colour')}
          </Label>
          <Input
            id={`${id}-bgv`}
            placeholder={v.backgroundStyle === 'image' ? 'https://…/bg.jpg' : '#111827'}
            value={v.backgroundValue}
            onChange={(e) => set('backgroundValue', e.target.value)}
          />
          {err('backgroundValue')}
        </div>
      ) : null}
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${id}-welcome`}>
          {t('admin.guestExperience.branding.welcome', 'Welcome text')}
        </Label>
        <Textarea
          id={`${id}-welcome`}
          rows={2}
          maxLength={500}
          value={v.welcomeText}
          onChange={(e) => set('welcomeText', e.target.value)}
        />
        {err('welcomeText')}
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${id}-terms`}>
          {t('admin.guestExperience.branding.terms', 'Terms of use')}
        </Label>
        <Textarea
          id={`${id}-terms`}
          rows={4}
          maxLength={5000}
          value={v.termsText}
          onChange={(e) => set('termsText', e.target.value)}
        />
        {err('termsText')}
      </div>
    </div>
  );
}

export function GuestBrandingPage() {
  const { t, te } = useLocale();
  const settings = useExperienceSettings();
  const guest = useGuestSettings();
  const spots = useGuestSpots();
  const save = useSaveExperience();
  const saveSpot = useSaveSpotBranding();
  const clearSpot = useClearSpotBranding();

  const [v, setV] = useState<ExperienceFormValues>(() => experienceToForm(undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [spotId, setSpotId] = useState<number | null>(null);
  const spotBranding = useSpotBranding(spotId);
  const [sv, setSv] = useState<SpotBrandingFormValues>(() => spotBrandingToForm(null));
  const [spotErrors, setSpotErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings.data) setV(experienceToForm(settings.data));
  }, [settings.data]);
  useEffect(() => {
    setSv(spotBrandingToForm(spotBranding.data));
    setSpotErrors({});
  }, [spotBranding.data, spotId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = experienceSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    try {
      await save.mutateAsync(parsed.data);
      toast.success(t('admin.guestExperience.branding.saved', 'Captive page saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  const submitSpot = async (e: FormEvent) => {
    e.preventDefault();
    if (!spotId) return;
    const parsed = spotBrandingSchema.safeParse(sv);
    if (!parsed.success) {
      setSpotErrors(fieldErrors(parsed.error));
      return;
    }
    setSpotErrors({});
    try {
      await saveSpot.mutateAsync({ spotId, values: parsed.data });
      toast.success(t('admin.guestExperience.branding.spotSaved', 'Spot look saved'));
    } catch (err) {
      handleApiError(err);
    }
  };

  const tenantLook = formToBranding(v);
  const spot = (spots.data ?? []).find((s) => s.id === spotId) ?? null;
  const title = guest.data?.portalTitle || t('marketing.guestWifi.title', 'Free Wi-Fi');
  const modes = [
    {
      value: 'phone_only',
      label: t('admin.guestExperience.identity.modePhone', 'Phone number only'),
    },
    {
      value: 'phone_and_name',
      label: t('admin.guestExperience.identity.modeName', 'Phone + full name'),
    },
    {
      value: 'phone_and_nid',
      label: t('admin.guestExperience.identity.modeNid', 'Phone + NID and date of birth'),
    },
  ];
  const NONE = '__none__';

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestExperience.branding.title', 'Captive page')}
        subtitle={t(
          'admin.guestExperience.branding.subtitle',
          'Your logo, colours and words on the guest sign-in page, plus how guests prove who they are.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Captive page' },
        ]}
      />
      <GuestNav />
      {settings.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={settings.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => settings.refetch()}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t('admin.guestExperience.branding.tenantTitle', 'All spots')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submit} noValidate className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="exp-mode">
                        {t('admin.guestExperience.identity.mode', 'Identity check')}
                      </Label>
                      <Select
                        value={v.identityMode}
                        onValueChange={(x) =>
                          setV((p) => ({
                            ...p,
                            identityMode:
                              x === 'phone_and_nid' || x === 'phone_and_name' ? x : 'phone_only',
                          }))
                        }
                        items={modes}
                      >
                        <SelectTrigger id="exp-mode" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {modes.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="exp-days">
                        {t(
                          'admin.guestExperience.branding.rememberDays',
                          'Remember devices for (days)',
                        )}
                      </Label>
                      <Input
                        id="exp-days"
                        inputMode="numeric"
                        value={v.rememberDays}
                        onChange={(e) => setV((p) => ({ ...p, rememberDays: e.target.value }))}
                      />
                      {errors.rememberDays ? (
                        <p className="text-destructive text-xs">{te(errors.rememberDays)}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <Label htmlFor="exp-ads">
                        {t('admin.guestExperience.branding.ads', 'Free minutes for watching ads')}
                      </Label>
                      <Switch
                        id="exp-ads"
                        checked={v.adsEnabled}
                        onCheckedChange={(x) => setV((p) => ({ ...p, adsEnabled: x === true }))}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <Label htmlFor="exp-reviews">
                        {t('admin.guestExperience.branding.reviews', 'Guests can rate spots')}
                      </Label>
                      <Switch
                        id="exp-reviews"
                        checked={v.reviewsEnabled}
                        onCheckedChange={(x) => setV((p) => ({ ...p, reviewsEnabled: x === true }))}
                      />
                    </div>
                  </div>
                  <LookFields
                    id="exp"
                    v={v}
                    setV={(fn) => setV(fn)}
                    errors={errors}
                    allowInherit={false}
                  />
                  <div className="flex justify-end">
                    <Can code="GuestWifi.Configure">
                      <Button type="submit" disabled={save.isPending || settings.isLoading}>
                        {t('common.save', 'Save')}
                      </Button>
                    </Can>
                  </div>
                </form>
              </CardContent>
            </Card>
            <div className="lg:sticky lg:top-4 lg:self-start">
              <BrandingPreview
                branding={tenantLook}
                title={title}
                spotName={t('admin.guestExperience.branding.previewSpot', 'Your spot')}
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t('admin.guestExperience.branding.spotTitle', 'One spot looks different')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="spot-pick">
                    {t('admin.guestExperience.branding.pickSpot', 'Spot')}
                  </Label>
                  <Select
                    value={spotId ? String(spotId) : NONE}
                    onValueChange={(x) => setSpotId(x && x !== NONE ? Number(x) : null)}
                    items={[
                      {
                        value: NONE,
                        label: t('admin.guestExperience.branding.pickSpotHint', 'Pick a spot'),
                      },
                      ...(spots.data ?? []).map((s) => ({ value: String(s.id), label: s.name })),
                    ]}
                  >
                    <SelectTrigger id="spot-pick" className="w-full sm:w-72">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>
                        {t('admin.guestExperience.branding.pickSpotHint', 'Pick a spot')}
                      </SelectItem>
                      {(spots.data ?? []).map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {spotId ? (
                  <form onSubmit={submitSpot} noValidate className="space-y-5">
                    <p className="text-muted-foreground text-xs">
                      {t(
                        'admin.guestExperience.branding.spotHint',
                        'Leave a field empty to use the value above.',
                      )}
                    </p>
                    <LookFields
                      id="spot"
                      v={sv}
                      setV={(fn) => setSv((p) => fn(p))}
                      errors={spotErrors}
                      allowInherit
                    />
                    <div className="flex justify-end gap-2">
                      <Can code="GuestWifi.Configure">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={clearSpot.isPending || !spotBranding.data}
                          onClick={() =>
                            clearSpot.mutate(spotId, {
                              onSuccess: () =>
                                toast.success(
                                  t(
                                    'admin.guestExperience.branding.spotCleared',
                                    'Spot uses the ISP look again',
                                  ),
                                ),
                            })
                          }
                        >
                          {t('admin.guestExperience.branding.clear', 'Use the ISP look')}
                        </Button>
                      </Can>
                      <Can code="GuestWifi.Configure">
                        <Button type="submit" disabled={saveSpot.isPending}>
                          {t('common.save', 'Save')}
                        </Button>
                      </Can>
                    </div>
                  </form>
                ) : null}
              </CardContent>
            </Card>
            {spotId ? (
              <div className="lg:sticky lg:top-4 lg:self-start">
                <BrandingPreview
                  branding={mergeBranding(tenantLook, formToBranding(sv))}
                  title={title}
                  spotName={spot?.name ?? ''}
                />
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
