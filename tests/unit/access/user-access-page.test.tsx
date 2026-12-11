import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { UserAccessPage } from '@/features/admin/user-access';
import { accessApi } from '@/features/admin/user-access/api';
import { ApiError } from '@/lib/api/client';
import { useAccessStore } from '@/stores/access-store';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/features/admin/user-access/api', () => ({
  accessApi: {
    catalog: vi.fn(),
    roles: vi.fn(),
    createRole: vi.fn(),
    updateRole: vi.fn(),
    deleteRole: vi.fn(),
    setRolePermissions: vi.fn(),
    users: vi.fn(),
    user: vi.fn(),
    saveUser: vi.fn(),
    audit: vi.fn(),
    pops: vi.fn(),
  },
}));
const api = vi.mocked(accessApi);

const template = {
  id: 5,
  name: 'Collector',
  description: 'Collects bills',
  portal: 'employee',
  isSystem: false,
  editable: true,
  deletable: true,
  users: 0,
  permissions: [] as string[],
};

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <UserAccessPage />
    </QueryClientProvider>,
  );

describe('user access page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAccessStore.setState({
      scope: { type: 'tenant' },
      permissions: { 'Access.View': true, 'Access.Manage': true },
    });
    api.catalog.mockResolvedValue([]);
    api.roles.mockResolvedValue([template]);
  });

  it('shows a retry when the templates cannot be loaded', async () => {
    api.roles.mockRejectedValueOnce(new Error('down'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Collector')).toBeInTheDocument();
  });

  it('shows the empty state', async () => {
    api.roles.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No templates yet')).toBeInTheDocument();
  });

  it('deletes only after confirming and explains ROLE_IN_USE', async () => {
    api.deleteRole.mockRejectedValue(new ApiError('2 user(s) still use this template', 409, 'ROLE_IN_USE'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Collector' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(api.deleteRole).not.toHaveBeenCalled();

    const buttons = await screen.findAllByRole('button', { name: 'Delete' });
    fireEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('still assigned')));
  });

  it('is read-only without Access.Manage', async () => {
    useAccessStore.setState({ permissions: { 'Access.View': true } });
    renderPage();
    expect(await screen.findByRole('button', { name: 'View Collector' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New template' })).not.toBeInTheDocument();
  });
});
