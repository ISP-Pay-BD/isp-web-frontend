import { useCallback } from 'react';
import { useAccessStore } from '@/stores/access-store';
import type { PermissionCode } from './codes.generated';

export type { PermissionCode };

/** One-off check for event handlers and non-React code. Does not re-render on change: use `useCan` in components. */
export function can(code: PermissionCode): boolean {
  return useAccessStore.getState().permissions[code] === true;
}

export function useCan(): (code: PermissionCode) => boolean {
  const permissions = useAccessStore((s) => s.permissions);
  return useCallback((code: PermissionCode) => permissions[code] === true, [permissions]);
}

/** A POP-bound login: ISP-level endpoints answer it 404. */
export function useIsPopScoped(): boolean {
  return useAccessStore((s) => s.scope?.type === 'pop_subtree');
}
