'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useTranslations } from '@/i18n/locale-context';
import { useAccessStore } from '@/stores/access-store';

/**
 * Keeps `/me/access` current for a signed-in portal: first load, every route change, return to the tab
 * (all deduped by the store), and the toast for a refused call.
 */
export function useAccessSync(enabled: boolean, pathname: string) {
  const t = useTranslations();
  // `idle` again after the account changed under a mounted layout.
  const idle = useAccessStore((s) => s.status === 'idle');
  const deniedCount = useAccessStore((s) => s.deniedCount);
  const seenDenied = useRef(deniedCount);

  useEffect(() => {
    if (enabled) void useAccessStore.getState().refresh();
  }, [enabled, pathname, idle]);

  useEffect(() => {
    if (!enabled) return;
    const onReturn = () => {
      if (document.visibilityState === 'visible') void useAccessStore.getState().refresh();
    };
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      window.removeEventListener('focus', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [enabled]);

  useEffect(() => {
    if (deniedCount > seenDenied.current) {
      toast.error(t('shared.permission.denied', 'You do not have permission to do this.'), { id: 'permission-denied' });
    }
    seenDenied.current = deniedCount;
  }, [deniedCount, t]);
}
