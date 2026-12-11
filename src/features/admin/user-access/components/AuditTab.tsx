'use client';

import { useState } from 'react';
import { History } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { TablePagination } from '@/components/shared/TablePagination';
import { useLocale } from '@/i18n/locale-context';
import { useAccessAudit, useTemplates } from '../hooks/use-user-access';
import { auditActionLabel } from '../labels';
import { LoadError } from './QueryStates';

export function AuditTab() {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const audit = useAccessAudit({ page });
  const templates = useTemplates();

  if (audit.isLoading) return <PageSkeleton variant="table" rows={6} />;
  if (!audit.data) return <LoadError error={audit.error} onRetry={() => void audit.refetch()} />;
  if (audit.data.items.length === 0) {
    return (
      <EmptyState
        icon={<History className="h-6 w-6" />}
        title={t('admin.userAccess.audit.empty', 'No changes yet')}
        description={t('admin.userAccess.audit.emptyHint', 'Every access change is listed here.')}
      />
    );
  }

  const target = (userId: number | null, roleId: number | null) => {
    if (userId) return t('admin.userAccess.audit.user', 'User #{id}', { id: userId });
    const name = templates.data?.find((r) => r.id === roleId)?.name;
    return name ?? t('admin.userAccess.audit.template', 'Template #{id}', { id: roleId ?? 0 });
  };

  return (
    <div className="border-border/60 bg-card overflow-x-auto rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('admin.userAccess.audit.when', 'When')}</TableHead>
            <TableHead>{t('admin.userAccess.audit.who', 'Who')}</TableHead>
            <TableHead>{t('admin.userAccess.audit.what', 'What')}</TableHead>
            <TableHead>{t('admin.userAccess.audit.target', 'Changed')}</TableHead>
            <TableHead>{t('admin.userAccess.audit.details', 'Details')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {audit.data.items.map((a) => (
            <TableRow key={a.id}>
              <TableCell className="text-muted-foreground font-mono text-xs whitespace-nowrap">{a.createdAt}</TableCell>
              <TableCell>{a.actorName}</TableCell>
              <TableCell>{auditActionLabel(t, a.action)}</TableCell>
              <TableCell>{target(a.targetUserId, a.targetRoleId)}</TableCell>
              <TableCell>
                <details>
                  <summary className="text-primary cursor-pointer text-xs">
                    {t('admin.userAccess.audit.show', 'Show')}
                  </summary>
                  <pre className="bg-muted/40 mt-2 max-h-60 max-w-md overflow-auto rounded-lg p-2 text-xs">
                    {JSON.stringify({ before: a.before, after: a.after }, null, 2)}
                  </pre>
                </details>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        currentPage={page}
        pageSize={audit.data.perPage}
        totalItems={audit.data.total}
        onPageChange={setPage}
        onPageSizeChange={() => undefined}
        pageSizeOptions={[audit.data.perPage]}
      />
    </div>
  );
}
