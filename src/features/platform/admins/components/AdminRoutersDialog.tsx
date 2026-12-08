'use client';

import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { platformDateTime } from '@/features/platform/shared';
import { useTranslations } from '@/i18n/locale-context';
import type { PlatformAdminUser } from '@/features/platform/types';
import { useAdminDetails } from '../hooks/use-admin-management';

/** The "Routers" row action: this admin's routers, read-only. */
export function AdminRoutersDialog({ admin, onClose }: { admin: Pick<PlatformAdminUser, 'id' | 'name' | 'organizationName'> | null; onClose: () => void }) {
  const t = useTranslations();
  return (
    <Dialog open={Boolean(admin)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{t('platform.admins.routers.title', 'Routers')}</DialogTitle>
          <DialogDescription>{admin?.organizationName ?? admin?.name}</DialogDescription>
        </DialogHeader>
        {admin ? <RouterList id={admin.id} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function RouterList({ id }: { id: string }) {
  const t = useTranslations();
  const { data, isLoading, isError } = useAdminDetails(id);

  if (isLoading) return <p className="text-muted-foreground text-sm">{t('common.loading', 'Loading...')}</p>;
  if (isError || !data) {
    return <p className="text-destructive text-sm">{t('platform.admins.routers.loadFailed', 'Could not load routers')}</p>;
  }
  if (data.routers.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('platform.admins.routers.empty', 'This admin has no routers.')}</p>;
  }
  return (
    <ul className="divide-border/60 divide-y">
      {data.routers.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <div>
            <p className="font-medium">{r.name}</p>
            {r.lastSeenAt ? (
              <p className="text-muted-foreground text-xs">
                {t('platform.admins.routers.lastSeen', 'Last seen {date}', { date: platformDateTime(r.lastSeenAt) })}
              </p>
            ) : null}
          </div>
          <Badge variant="outline" className="capitalize">
            {r.status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
