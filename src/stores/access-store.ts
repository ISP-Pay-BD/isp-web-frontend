'use client';

import { create } from 'zustand';
import { registerPermissionDeniedHandler } from '@/lib/api/client';
import { fetchAccess, type AccessData } from '@/lib/api/services/access.service';
import { forScope } from '@/lib/permissions/pop-scope';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';

/** Non-forced calls (route change, focus) inside this window reuse the last answer. */
const DEDUPE_MS = 5000;

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface AccessState {
  status: Status;
  version: string | null;
  portal: AccessData['portal'] | null;
  user: AccessData['user'] | null;
  scope: AccessData['scope'] | null;
  /** Fail-closed: a code that is missing is not granted. */
  permissions: Record<string, boolean>;
  menu: AccessData['menu'];
  /** Bumped by every `403 PERMISSION_DENIED`; the portal guard turns it into a toast. */
  deniedCount: number;
  refresh: (opts?: { force?: boolean }) => Promise<void>;
  reset: () => void;
}

const EMPTY = {
  status: 'idle' as Status,
  version: null,
  portal: null,
  user: null,
  scope: null,
  permissions: {},
  menu: [],
  deniedCount: 0,
};

let inflight: Promise<void> | null = null;
let followUp: Promise<void> | null = null;
let fetchedAt = 0;
/** Bumped by `reset()`, so an answer for the previous account is dropped. */
let generation = 0;

/** Server permissions and menu. Never persisted: every page load asks the server again. */
export const useAccessStore = create<AccessState>()((set, get) => ({
  ...EMPTY,

  refresh: ({ force = false } = {}) => {
    if (inflight) {
      if (!force) return inflight;
      // The request in flight may predate the change: ask once more after it.
      followUp ??= inflight.then(() => {
        followUp = null;
        return get().refresh({ force: true });
      });
      return followUp;
    }
    if (!force && get().status === 'ready' && Date.now() - fetchedAt < DEDUPE_MS) return Promise.resolve();

    const mine = generation;
    fetchedAt = Date.now();
    if (get().status !== 'ready') set({ status: 'loading' });

    inflight = fetchAccess(get().version)
      .then((data) => {
        if (mine !== generation) return;
        if (!data) {
          set({ status: 'ready' });
          return;
        }
        const previous = get().version;
        set({
          status: 'ready',
          version: data.version,
          portal: data.portal,
          user: data.user,
          scope: data.scope,
          permissions: forScope(data.scope, data.permissions),
          menu: data.menu ?? [],
        });
        // Data on screen may belong to the old scope.
        if (previous && previous !== data.version) void queryClient.invalidateQueries();
      })
      .catch(() => {
        // A failed re-check keeps what we have; the API is the real gate.
        if (mine === generation && get().status !== 'ready') set({ status: 'error' });
      })
      .finally(() => {
        if (mine === generation) inflight = null;
      });
    return inflight;
  },

  reset: () => {
    generation += 1;
    inflight = null;
    followUp = null;
    fetchedAt = 0;
    set(EMPTY);
  },
}));

// Login, logout and "Log in as" all change the signed-in user.
useAuthStore.subscribe((state, previous) => {
  if (state.user?.id !== previous.user?.id) useAccessStore.getState().reset();
});

registerPermissionDeniedHandler(() => {
  useAccessStore.setState((s) => ({ deniedCount: s.deniedCount + 1 }));
  void useAccessStore.getState().refresh({ force: true });
});
