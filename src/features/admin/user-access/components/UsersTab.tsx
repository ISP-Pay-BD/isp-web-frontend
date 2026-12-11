'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { SearchInput } from '@/components/shared/SearchInput';
import { TablePagination } from '@/components/shared/TablePagination';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useLocale } from '@/i18n/locale-context';
import { useAccessUsers, useTemplates } from '../hooks/use-user-access';
import { portalLabel, scopeLabel } from '../labels';
import { portalOfRole } from '../lib/matrix';
import { LoadError } from './QueryStates';
import { UserAccessEditor } from './UserAccessEditor';
import { SELECT_CLASS } from './fields';
import type { AccessUser } from '../types';

export function UsersTab({ canEdit, portal }: { canEdit: boolean; portal: 'admin' | 'platform' }) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const [roleId, setRoleId] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AccessUser | null>(null);
  const query = useDebouncedValue(search.trim(), 300);
  const users = useAccessUsers({ search: query || undefined, role_id: roleId, page });
  const templates = useTemplates();

  if (open) return <UserAccessEditor user={open} portal={portal} canEdit={canEdit} onClose={() => setOpen(null)} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="flex-1"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder={t('admin.userAccess.users.search', 'Search name or email')}
        />
        <select
          className={SELECT_CLASS}
          aria-label={t('admin.userAccess.users.templateFilter', 'Template')}
          value={roleId ?? ''}
          onChange={(e) => {
            setRoleId(e.target.value ? Number(e.target.value) : undefined);
            setPage(1);
          }}
        >
          <option value="">{t('admin.userAccess.users.allTemplates', 'All templates')}</option>
          {templates.data?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {users.isLoading ? (
        <PageSkeleton variant="table" rows={6} />
      ) : !users.data ? (
        <LoadError error={users.error} onRetry={() => void users.refetch()} />
      ) : users.data.items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={t('admin.userAccess.users.empty', 'No users found')}
          description={t('admin.userAccess.users.emptyHint', 'Try another name or template.')}
        />
      ) : (
        <div className="border-border/60 bg-card overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.userAccess.users.colUser', 'User')}</TableHead>
                <TableHead>{t('admin.userAccess.users.colTemplate', 'Template')}</TableHead>
                <TableHead>{t('admin.userAccess.users.colScope', 'Scope')}</TableHead>
                <TableHead className="text-right">{t('admin.userAccess.users.colAction', 'Action')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.data.items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="font-medium">{u.name}</div>
                    <div className="text-muted-foreground text-xs">
                      {[u.email, portalLabel(t, portalOfRole(u.loginRole))].filter(Boolean).join(' · ')}
                    </div>
                  </TableCell>
                  <TableCell>{u.roleName ?? t('admin.userAccess.users.noTemplate', 'No template')}</TableCell>
                  <TableCell>{scopeLabel(t, u.scope)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setOpen(u)}
                      aria-label={t('admin.userAccess.users.manageName', 'Manage access of {name}', { name: u.name })}
                    >
                      {t('admin.userAccess.users.manage', 'Manage access')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            currentPage={page}
            pageSize={users.data.perPage}
            totalItems={users.data.total}
            onPageChange={setPage}
            onPageSizeChange={() => undefined}
            pageSizeOptions={[users.data.perPage]}
          />
        </div>
      )}
    </div>
  );
}
