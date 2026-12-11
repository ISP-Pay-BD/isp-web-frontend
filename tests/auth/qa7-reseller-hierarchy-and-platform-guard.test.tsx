import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminHierarchyPage } from '@/features/admin/hierarchy/pages/AdminHierarchyPage';
import { useAccessStore } from '@/stores/access-store';

const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/platform/admins',
}));

vi.mock('@/i18n/locale-context', () => ({
  useTranslations: () => (_key: string, fallback?: string) => fallback ?? _key,
}));

const hierarchyExplorerSpy = vi.fn();
vi.mock('@/features/shared/hierarchy', () => ({
  HierarchyExplorer: (props: { scope: string; resellerId?: string }) => {
    hierarchyExplorerSpy(props);
    return (
      <div
        data-testid="hierarchy-explorer"
        data-scope={props.scope}
        data-reseller-id={props.resellerId ?? ''}
      />
    );
  },
}));

const authState = {
  user: {
    id: '1002',
    role: 'resellerAdmin',
    status: 'active',
  },
  isAuthenticated: true,
  authReady: true,
  restoreSession: vi.fn(),
};

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: Object.assign((selector: (s: typeof authState) => unknown) => selector(authState), {
    subscribe: () => () => {},
  }),
  registerAuthHandlers: () => {},
}));

vi.mock('@/hooks/use-auth-hydrated', () => ({
  useAuthHydrated: () => true,
}));

vi.mock('@/components/layout/AppShell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/layout/PortalPageMotion', () => ({
  PortalPageMotion: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('QA7: reseller hierarchy & platform route guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = { id: '1002', role: 'resellerAdmin', status: 'active' };
    authState.isAuthenticated = true;
    authState.authReady = true;
    useAccessStore.setState({ portal: 'reseller' });
  });

  it('passes signed-in reseller user.id instead of hardcoded pop_uttara', () => {
    render(<AdminHierarchyPage />);
    const el = screen.getByTestId('hierarchy-explorer');
    expect(el.getAttribute('data-scope')).toBe('reseller');
    expect(el.getAttribute('data-reseller-id')).toBe('1002');
    expect(hierarchyExplorerSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'reseller',
        resellerId: '1002',
      }),
    );
  });

  it('passes scope=admin and undefined resellerId for tenant admin', () => {
    authState.user = { id: '1001', role: 'admin', status: 'active' };
    useAccessStore.setState({ portal: 'admin' });
    render(<AdminHierarchyPage />);
    const el = screen.getByTestId('hierarchy-explorer');
    expect(el.getAttribute('data-scope')).toBe('admin');
    expect(el.getAttribute('data-reseller-id')).toBe('');
  });

  it('redirects resellerAdmin on /platform/* to /403 and keeps them signed in', async () => {
    const { default: PlatformLayout } = await import('@/app/(portal)/platform/layout');
    render(
      <PlatformLayout>
        <div data-testid="platform-secret">Platform Admins</div>
      </PlatformLayout>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/403');
    expect(mockReplace).not.toHaveBeenCalledWith(expect.stringContaining('/login'));
    expect(screen.queryByTestId('platform-secret')).toBeNull();
    expect(authState.isAuthenticated).toBe(true);
  });
});
