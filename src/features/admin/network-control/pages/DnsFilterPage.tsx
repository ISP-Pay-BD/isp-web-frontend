'use client';

import { useMemo, useState } from 'react';
import type { LegacyColumnDef } from '@tanstack/react-table/legacy';
import { toast } from 'sonner';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/features/admin/shared/components/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/features/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { NetworkControlNav } from '../components/NetworkControlNav';
import { ProfileFormDialog } from '../components/ProfileFormDialog';
import {
  useAssignProfile,
  useDeleteProfile,
  useDnsAssignments,
  useDnsPreview,
  useDnsProfiles,
} from '../hooks/useNetworkControl';
import type { DnsAssignment, DnsProfile } from '../types';
import { Can, useCan } from '@/lib/permissions';

const DEFAULT = 'default';

function PreviewDialog({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { t } = useLocale();
  const preview = useDnsPreview(id);
  const p = preview.data;
  return (
    <Dialog open={id !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {t('admin.networkControl.dns.previewTitle', 'What routers receive')}
          </DialogTitle>
        </DialogHeader>
        {preview.isLoading || !p ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="space-y-3 text-sm">
            <p>
              <span className="text-muted-foreground">
                {t('admin.networkControl.dns.servers', 'DNS servers')}:{' '}
              </span>
              <span className="font-mono text-xs">
                {p.servers.length
                  ? p.servers.join(', ')
                  : t('admin.networkControl.dns.routerDns', "router's own")}
              </span>
            </p>
            <p>
              <span className="text-muted-foreground">
                {t('admin.networkControl.dns.safeSearch', 'Force safe search')}:{' '}
              </span>
              {p.safeSearch ? t('admin.networkControl.yes', 'Yes') : t('admin.networkControl.no', 'No')}
            </p>
            <div>
              <p className="text-muted-foreground mb-1">
                {t('admin.networkControl.dns.blockedCount', '{n} domains blocked on the router', {
                  n: p.blockDomains.length,
                })}
              </p>
              <pre className="bg-muted max-h-60 overflow-auto rounded-md p-2 font-mono text-xs">
                {p.blockDomains.join('\n') || '—'}
              </pre>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DnsFilterPage() {
  const { t } = useLocale();
  const profiles = useDnsProfiles();
  const assignments = useDnsAssignments();
  const remove = useDeleteProfile();
  const assign = useAssignProfile();
  const can = useCan();
  const [editing, setEditing] = useState<DnsProfile | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<DnsProfile | null>(null);
  const [previewing, setPreviewing] = useState<number | null>(null);

  const list = profiles.data ?? [];
  const defaultName = list.find((p) => p.isDefault)?.name;

  const categories = (p: DnsProfile) =>
    [
      p.blockAdult && t('admin.networkControl.dns.adult', 'Adult sites'),
      p.blockGambling && t('admin.networkControl.dns.gambling', 'Gambling and betting'),
      p.blockMalware && t('admin.networkControl.dns.malware', 'Malware and phishing'),
      p.blockSocial && t('admin.networkControl.dns.social', 'Social media'),
      p.safeSearch && t('admin.networkControl.dns.safeSearch', 'Force safe search'),
    ].filter(Boolean) as string[];

  const profileColumns: LegacyColumnDef<DnsProfile, unknown>[] = [
    {
      accessorKey: 'name',
      header: t('admin.networkControl.dns.colName', 'Profile'),
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{row.original.name}</span>
          {row.original.isDefault ? (
            <Badge variant="outline" tone="info">
              {t('admin.networkControl.dns.default', 'Default')}
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      id: 'blocks',
      header: t('admin.networkControl.dns.colBlocks', 'Blocks'),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {categories(row.original).map((c) => (
            <Badge key={c} variant="outline" tone="neutral">
              {c}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      accessorKey: 'spots',
      header: t('admin.networkControl.dns.colSpots', 'Spots'),
      cell: ({ row }) => <span className="tabular-nums">{row.original.spots}</span>,
    },
    {
      id: 'actions',
      header: '',
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('admin.networkControl.dns.preview', 'Preview')}
            onClick={() => setPreviewing(row.original.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Can code="NetworkControl.Edit">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('common.edit', 'Edit')}
              onClick={() => {
                setEditing(row.original);
                setOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </Can>
          <Can code="NetworkControl.Edit">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('common.delete', 'Delete')}
              onClick={() => setDeleting(row.original)}
            >
              <Trash2 className="text-destructive h-4 w-4" />
            </Button>
          </Can>
        </div>
      ),
    },
  ];

  const profileItems = useMemo(
    () => [
      {
        value: DEFAULT,
        label: defaultName
          ? t('admin.networkControl.dns.followDefault', 'Default ({name})', { name: defaultName })
          : t('admin.networkControl.dns.noFilter', 'No filter'),
      },
      ...list.map((p) => ({ value: String(p.id), label: p.name })),
    ],
    [list, defaultName, t],
  );

  const assignColumns: LegacyColumnDef<DnsAssignment, unknown>[] = [
    {
      accessorKey: 'spotName',
      header: t('admin.networkControl.dns.colSpot', 'Spot'),
      enableHiding: false,
      cell: ({ row }) => <span className="text-sm font-medium">{row.original.spotName}</span>,
    },
    {
      id: 'profile',
      header: t('admin.networkControl.dns.colProfile', 'Filter profile'),
      enableHiding: false,
      cell: ({ row }) => (
        <div className="w-64">
          <Select
            value={row.original.profileId ? String(row.original.profileId) : DEFAULT}
            items={profileItems}
            disabled={assign.isPending || !can('NetworkControl.Edit')}
            onValueChange={(x) => {
              if (!x) return;
              assign.mutate(
                { spotId: row.original.spotId, profileId: x === DEFAULT ? null : Number(x) },
                {
                  onSuccess: () =>
                    toast.success(t('admin.networkControl.dns.assigned', 'Filter updated')),
                  onError: (error) => handleApiError(error),
                },
              );
            }}
          >
            <SelectTrigger aria-label={t('admin.networkControl.dns.colProfile', 'Filter profile')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {profileItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.networkControl.dns.title', 'DNS content filter')}
        subtitle={t(
          'admin.networkControl.dns.subtitle',
          'Block adult, gambling, malware or social sites on spots. Routers switch to filtering DNS and block your own list.',
        )}
        breadcrumb={[
          { label: 'Dashboard', url: '/admin/dashboard' },
          {
            label: t('admin.networkControl.title', 'Network control'),
            url: '/admin/network-control',
          },
          { label: t('admin.networkControl.nav.dns', 'DNS filter') },
        ]}
        actions={
          <Can code="NetworkControl.Edit">
            <Button
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('admin.networkControl.dns.add', 'Add profile')}
            </Button>
          </Can>
        }
      />
      <NetworkControlNav />
      {profiles.isError ? (
        <EmptyState
          variant="error"
          title={t('admin.networkControl.loadFailed', 'Could not load network control')}
          description={profiles.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => profiles.refetch()}
        />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              {t('admin.networkControl.dns.profiles', 'Filter profiles')}
            </h2>
            <DataTable
              columns={profileColumns}
              data={list}
              isLoading={profiles.isLoading}
              getRowId={(r) => String(r.id)}
              searchPlaceholder={t('admin.networkControl.dns.search', 'Search profiles...')}
              emptyTitle={t('admin.networkControl.dns.empty', 'No filter profiles yet')}
              emptyDescription={t(
                'admin.networkControl.dns.emptyDesc',
                'Add a profile such as "Family" and make it the default, or assign it to single spots.',
              )}
            />
          </section>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              {t('admin.networkControl.dns.assignments', 'Spots')}
            </h2>
            <DataTable
              columns={assignColumns}
              data={assignments.data ?? []}
              isLoading={assignments.isLoading}
              getRowId={(r) => String(r.spotId)}
              searchPlaceholder={t('admin.networkControl.dns.searchSpots', 'Search spots...')}
              emptyTitle={t('admin.networkControl.dns.noSpots', 'No spots yet')}
            />
          </section>
        </>
      )}
      <ProfileFormDialog open={open} onOpenChange={setOpen} profile={editing} />
      <PreviewDialog id={previewing} onClose={() => setPreviewing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t('admin.networkControl.dns.deleteTitle', 'Delete this profile?')}
        description={t(
          'admin.networkControl.dns.deleteDesc',
          'Its spots fall back to the default profile.',
        )}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () =>
              toast.success(t('admin.networkControl.dns.deleted', 'Profile deleted')),
            onError: (error) => handleApiError(error),
          });
          setDeleting(null);
        }}
      />
    </div>
  );
}
