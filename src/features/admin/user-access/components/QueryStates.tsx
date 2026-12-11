'use client';

import { EmptyState } from '@/components/shared/EmptyState';
import { errorMessage } from '@/lib/api/utils/error-handler';
import { useTranslations } from '@/i18n/locale-context';

/** The one error state of the access screens: message from the server and a retry. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTranslations();
  return (
    <EmptyState
      variant="error"
      className="min-h-48"
      title={t('admin.userAccess.loadFailed', 'Could not load this')}
      description={errorMessage(error)}
      actionLabel={t('common.retry', 'Retry')}
      onAction={onRetry}
    />
  );
}
