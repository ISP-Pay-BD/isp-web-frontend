'use client';

import { Can } from '@/lib/permissions';
import { useMemo, useState, type FormEvent } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { LogOut, RotateCcw } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { when } from '@/features/admin/radius/types';
import { GuestNav } from '@/features/admin/guest-wifi/components/GuestNav';
import { cleanPhone } from '@/features/marketing/guest-wifi/api';
import {
  useExperienceSettings,
  useIdentities,
  useRememberedDevices,
  useResetIdentity,
  useRevokeDevices,
} from '../hooks/useGuestExperience';
import {
  identityTone,
  type AdminGuestDevice,
  type AdminIdentity,
  type IdentityState,
} from '../types';

const ALL = '__all__';

export function GuestIdentityPage() {
  const { t } = useLocale();
  const settings = useExperienceSettings();
  const [status, setStatus] = useState('');
  const [phone, setPhone] = useState('');
  const identities = useIdentities({ status, phone });
  const reset = useResetIdentity();
  const [resetting, setResetting] = useState<AdminIdentity | null>(null);

  const [devicePhone, setDevicePhone] = useState('');
  const devices = useRememberedDevices(devicePhone);
  const revoke = useRevokeDevices();
  const [revokeFor, setRevokeFor] = useState<string | null>(null);
  const [revokeInput, setRevokeInput] = useState('');
  const [revokeError, setRevokeError] = useState<string | null>(null);

  const stateLabel = (s: IdentityState) =>
    s === 'verified'
      ? t('admin.guestExperience.identity.verified', 'Verified')
      : s === 'rejected'
        ? t('admin.guestExperience.identity.rejected', 'Not verified')
        : t('admin.guestExperience.identity.none', 'Not checked');

  const columns = useMemo<LegacyColumnDef<AdminIdentity, unknown>[]>(
    () => [
      {
        accessorKey: 'phone',
        header: t('admin.guestExperience.identity.colPhone', 'Phone'),
        enableHiding: false,
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.phone}</span>,
      },
      {
        accessorKey: 'status',
        header: t('admin.guestExperience.identity.colStatus', 'Identity'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={identityTone(row.original.status)}>
            {stateLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'fullName',
        header: t('admin.guestExperience.identity.colName', 'Name'),
        cell: ({ row }) => <span className="text-sm">{row.original.fullName ?? '—'}</span>,
      },
      {
        accessorKey: 'nidMasked',
        header: t('admin.guestExperience.identity.colNid', 'NID'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.nidMasked ?? '—'}
            {row.original.provider === 'mock' ? (
              <span className="text-muted-foreground ml-1.5">
                {t('admin.guestExperience.identity.mock', '(test mode)')}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        accessorKey: 'note',
        header: t('admin.guestExperience.identity.colNote', 'Note'),
        cell: ({ row }) => (
          <span className="text-muted-foreground text-xs">
            {row.original.note ?? ''}
            {row.original.attempts > 0
              ? ` · ${t('admin.guestExperience.identity.tries', '{n} tries', { n: String(row.original.attempts) })}`
              : ''}
          </span>
        ),
      },
      {
        accessorKey: 'verifiedAt',
        header: t('admin.guestExperience.identity.colVerified', 'Verified at'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.verifiedAt)}</span>,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) =>
          row.original.status === 'none' ? null : (
            <div className="flex justify-end">
              <Can code="GuestWifi.Configure">
                <Button variant="ghost" size="sm" onClick={() => setResetting(row.original)}>
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  {t('admin.guestExperience.identity.reset', 'Ask again')}
                </Button>
              </Can>
            </div>
          ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stateLabel only depends on t
    [t],
  );

  const deviceColumns = useMemo<LegacyColumnDef<AdminGuestDevice, unknown>[]>(
    () => [
      {
        accessorKey: 'phone',
        header: t('admin.guestExperience.identity.colPhone', 'Phone'),
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.phone}</span>,
      },
      {
        accessorKey: 'label',
        header: t('admin.guestExperience.devices.colDevice', 'Device'),
        cell: ({ row }) => <span className="text-sm">{row.original.label ?? '—'}</span>,
      },
      {
        accessorKey: 'lastUsedAt',
        header: t('admin.guestExperience.devices.colLastUsed', 'Last used'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.lastUsedAt)}</span>,
      },
      {
        accessorKey: 'expiresAt',
        header: t('admin.guestExperience.devices.colExpires', 'Expires'),
        cell: ({ row }) => <span className="text-xs">{when(row.original.expiresAt)}</span>,
      },
      {
        accessorKey: 'revokedAt',
        header: t('admin.guestExperience.devices.colState', 'State'),
        cell: ({ row }) => (
          <Badge variant="outline" tone={row.original.revokedAt ? 'neutral' : 'success'}>
            {row.original.revokedAt
              ? t('admin.guestExperience.devices.revoked', 'Signed out')
              : t('admin.guestExperience.devices.active', 'Remembered')}
          </Badge>
        ),
      },
    ],
    [t],
  );

  const statusItems = [
    { value: ALL, label: t('admin.guestWifi.all', 'All') },
    { value: 'verified', label: stateLabel('verified') },
    { value: 'rejected', label: stateLabel('rejected') },
    { value: 'none', label: stateLabel('none') },
  ];

  const askRevoke = (e: FormEvent) => {
    e.preventDefault();
    const p = cleanPhone(revokeInput);
    if (!p) {
      setRevokeError(
        t('marketing.guestWifi.badPhone', 'Enter an 11-digit mobile number like 017XXXXXXXX'),
      );
      return;
    }
    setRevokeError(null);
    setRevokeFor(p);
  };

  const mode = settings.data?.identityMode ?? 'phone_only';

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.guestExperience.identity.title', 'Guest identity')}
        subtitle={
          mode === 'phone_only'
            ? t(
                'admin.guestExperience.identity.subtitleOff',
                'Guests sign in with their phone only. Turn on an identity check on the Captive page tab.',
              )
            : mode === 'phone_and_nid'
              ? t(
                  'admin.guestExperience.identity.subtitleNid',
                  'Guests confirm their NID and date of birth before a pass starts. Only the last 4 digits are kept.',
                )
              : t(
                  'admin.guestExperience.identity.subtitleName',
                  'Guests enter their full name before a pass starts.',
                )
        }
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          { label: 'Guest Wi-Fi', url: '/admin/guest-wifi' },
          { label: 'Identity' },
        ]}
      />
      <GuestNav />

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="id-status">
            {t('admin.guestExperience.identity.colStatus', 'Identity')}
          </Label>
          <Select
            value={status || ALL}
            onValueChange={(x) => setStatus(x && x !== ALL ? String(x) : '')}
            items={statusItems}
          >
            <SelectTrigger id="id-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="id-phone">{t('admin.guestExperience.identity.colPhone', 'Phone')}</Label>
          <Input
            id="id-phone"
            inputMode="tel"
            className="w-48"
            placeholder="017…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      {identities.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.guestWifi.loadFailed', 'Could not load guest Wi-Fi')}
          description={identities.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => identities.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={identities.data ?? []}
          isLoading={identities.isLoading}
          getRowId={(r) => String(r.guestId)}
          emptyTitle={t('admin.guestExperience.identity.empty', 'No guests yet')}
        />
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-3">
          <CardTitle className="text-base">
            {t('admin.guestExperience.devices.title', 'Remembered devices')}
          </CardTitle>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dev-phone">
                {t('admin.guestExperience.devices.filter', 'Show for phone')}
              </Label>
              <Input
                id="dev-phone"
                inputMode="tel"
                className="w-44"
                placeholder="017…"
                value={devicePhone}
                onChange={(e) => setDevicePhone(e.target.value)}
              />
            </div>
            <form onSubmit={askRevoke} noValidate className="flex items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="dev-revoke">
                  {t('admin.guestExperience.devices.revokeLabel', 'Sign out every device of')}
                </Label>
                <Input
                  id="dev-revoke"
                  inputMode="tel"
                  className="w-44"
                  placeholder="01XXXXXXXXX"
                  value={revokeInput}
                  onChange={(e) => setRevokeInput(e.target.value)}
                />
              </div>
              <Can code="GuestWifi.Configure">
                <Button type="submit" variant="outline" disabled={revoke.isPending}>
                  <LogOut className="mr-1.5 h-4 w-4" />
                  {t('admin.guestExperience.devices.revoke', 'Sign out all')}
                </Button>
              </Can>
            </form>
          </div>
          {revokeError ? <p className="text-destructive w-full text-xs">{revokeError}</p> : null}
        </CardHeader>
        <CardContent>
          <DataTable
            columns={deviceColumns}
            data={devices.data ?? []}
            isLoading={devices.isLoading}
            getRowId={(r) => String(r.id)}
            emptyTitle={t('admin.guestExperience.devices.empty', 'No remembered devices')}
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetting !== null}
        onOpenChange={(o) => !o && setResetting(null)}
        title={t('admin.guestExperience.identity.resetTitle', 'Ask this guest again?')}
        description={t(
          'admin.guestExperience.identity.resetDesc',
          'The saved identity is removed. The guest must confirm again before the next pass.',
        )}
        confirmLabel={t('admin.guestExperience.identity.reset', 'Ask again')}
        destructive
        onConfirm={() => {
          if (!resetting) return;
          reset.mutate(resetting.guestId, {
            onSuccess: () =>
              toast.success(t('admin.guestExperience.identity.resetDone', 'Identity cleared')),
          });
          setResetting(null);
        }}
      />
      <ConfirmDialog
        open={revokeFor !== null}
        onOpenChange={(o) => !o && setRevokeFor(null)}
        title={t('admin.guestExperience.devices.revokeTitle', 'Sign out every device of {phone}?', {
          phone: revokeFor ?? '',
        })}
        description={t(
          'admin.guestExperience.devices.revokeDesc',
          'These devices stop signing in by themselves. The guest can still sign in with an SMS code.',
        )}
        confirmLabel={t('admin.guestExperience.devices.revoke', 'Sign out all')}
        destructive
        onConfirm={async () => {
          if (!revokeFor) return;
          try {
            const r = await revoke.mutateAsync(revokeFor);
            toast.success(
              t('admin.guestExperience.devices.revokedToast', '{n} devices signed out', {
                n: String(r.revoked),
              }),
            );
            setRevokeInput('');
          } catch (err) {
            handleApiError(err);
          }
          setRevokeFor(null);
        }}
      />
    </div>
  );
}
