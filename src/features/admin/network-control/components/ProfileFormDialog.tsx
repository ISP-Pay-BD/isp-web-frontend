'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { fieldErrors } from '@/features/admin/guest-wifi/schemas/guest.schema';
import { profileSchema, type ProfileFormValues } from '../schemas/network-control.schema';
import { useSaveProfile } from '../hooks/useNetworkControl';
import { domainList, type DnsProfile, type DnsProvider } from '../types';
import { Field, SwitchRow } from './Field';

export function profileToForm(p: DnsProfile | null): ProfileFormValues {
  return {
    name: p?.name ?? '',
    blockAdult: p?.blockAdult ?? true,
    blockGambling: p?.blockGambling ?? true,
    blockMalware: p?.blockMalware ?? true,
    blockSocial: p?.blockSocial ?? false,
    safeSearch: p?.safeSearch ?? false,
    provider: p?.provider ?? 'cleanbrowsing',
    customDns: p?.customDns ?? '',
    blocklist: p?.blocklist ?? '',
    allowlist: p?.allowlist ?? '',
    isDefault: p?.isDefault ?? false,
  };
}

export function ProfileFormDialog({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profile: DnsProfile | null;
}) {
  const { t } = useLocale();
  const save = useSaveProfile();
  const [v, setV] = useState<ProfileFormValues>(() => profileToForm(profile));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setV(profileToForm(profile));
      setErrors({});
    }
  }, [open, profile]);

  const set = <K extends keyof ProfileFormValues>(k: K, x: ProfileFormValues[K]) =>
    setV((p) => ({ ...p, [k]: x }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await save.mutateAsync({ id: profile?.id, values: parsed.data });
      toast.success(t('admin.networkControl.dns.saved', 'DNS profile saved'));
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  };

  const providerItems = [
    { value: 'cleanbrowsing', label: 'CleanBrowsing' },
    { value: 'opendns', label: 'OpenDNS FamilyShield' },
    { value: 'custom', label: t('admin.networkControl.dns.customProvider', 'My own DNS servers') },
  ];
  const blocked = domainList(v.blocklist).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {profile
              ? t('admin.networkControl.dns.editTitle', 'Edit filter profile')
              : t('admin.networkControl.dns.addTitle', 'Add filter profile')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4 py-1">
          <Field
            id="dp-name"
            label={t('admin.networkControl.dns.name', 'Name *')}
            error={errors.name}
          >
            <Input id="dp-name" value={v.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <div className="grid gap-2 sm:grid-cols-2">
            <SwitchRow
              id="dp-adult"
              label={t('admin.networkControl.dns.adult', 'Adult sites')}
              checked={v.blockAdult}
              onChange={(x) => set('blockAdult', x)}
            />
            <SwitchRow
              id="dp-gambling"
              label={t('admin.networkControl.dns.gambling', 'Gambling and betting')}
              checked={v.blockGambling}
              onChange={(x) => set('blockGambling', x)}
            />
            <SwitchRow
              id="dp-malware"
              label={t('admin.networkControl.dns.malware', 'Malware and phishing')}
              checked={v.blockMalware}
              onChange={(x) => set('blockMalware', x)}
            />
            <SwitchRow
              id="dp-social"
              label={t('admin.networkControl.dns.social', 'Social media')}
              checked={v.blockSocial}
              onChange={(x) => set('blockSocial', x)}
            />
          </div>
          <SwitchRow
            id="dp-safe"
            label={t('admin.networkControl.dns.safeSearch', 'Force safe search')}
            hint={t(
              'admin.networkControl.dns.safeSearchHint',
              'Google, YouTube and Bing show only safe results.',
            )}
            checked={v.safeSearch}
            onChange={(x) => set('safeSearch', x)}
          />
          <Field id="dp-provider" label={t('admin.networkControl.dns.provider', 'Filtering DNS')}>
            <Select
              value={v.provider}
              onValueChange={(x) => x && set('provider', x as DnsProvider)}
              items={providerItems}
            >
              <SelectTrigger id="dp-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {providerItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {v.provider === 'custom' ? (
            <Field
              id="dp-dns"
              label={t('admin.networkControl.dns.customDns', 'DNS server IPs')}
              error={errors.customDns}
              hint={t(
                'admin.networkControl.dns.customDnsHint',
                'Comma separated, e.g. 9.9.9.9, 149.112.112.112',
              )}
            >
              <Input
                id="dp-dns"
                value={v.customDns}
                onChange={(e) => set('customDns', e.target.value)}
              />
            </Field>
          ) : null}
          <Field
            id="dp-block"
            label={t('admin.networkControl.dns.blocklist', 'Also block these domains')}
            error={errors.blocklist}
            hint={t(
              'admin.networkControl.dns.listHint',
              'One domain per line; subdomains are included. {n} valid.',
              { n: blocked },
            )}
          >
            <Textarea
              id="dp-block"
              rows={4}
              className="font-mono text-xs"
              value={v.blocklist}
              onChange={(e) => set('blocklist', e.target.value)}
            />
          </Field>
          <Field
            id="dp-allow"
            label={t('admin.networkControl.dns.allowlist', 'Never block these domains')}
            error={errors.allowlist}
          >
            <Textarea
              id="dp-allow"
              rows={3}
              className="font-mono text-xs"
              value={v.allowlist}
              onChange={(e) => set('allowlist', e.target.value)}
            />
          </Field>
          <SwitchRow
            id="dp-default"
            label={t('admin.networkControl.dns.isDefault', 'Default for spots without a profile')}
            checked={v.isDefault}
            onChange={(x) => set('isDefault', x)}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
