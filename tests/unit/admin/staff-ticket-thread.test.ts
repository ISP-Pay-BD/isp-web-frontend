import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const httpMocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/api/client')>();
  return { ...mod, http: httpMocks };
});
vi.mock('@/lib/api/auth-utils', () => ({ getAuthUserId: () => 2 }));

import { useSupportTicket } from '@/features/admin/support/hooks/use-support';
import { useWorkOrder } from '@/features/admin/isp-ops/hooks/use-work-orders';

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);

describe('staff ticket thread (flat Rust ticket + GET /tickets/{id}/messages)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    httpMocks.get.mockImplementation(async (url: string) =>
      url.endsWith('/messages')
        ? [{ id: 9, author_user_id: 2, author_role: 'admin', body: 'Checking', created_at: '2026-10-01T03:30:00Z' }]
        : { id: 5, customer_id: 7, subject: 'No internet', body: 'Down since morning', status: 'open', created_at: '2026-10-01T03:00:00Z' },
    );
  });

  it('support desk shows the opening body and the replies', async () => {
    const { result } = renderHook(() => useSupportTicket('5'), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(httpMocks.get.mock.calls.map((c) => c[0])).toEqual(['/v1/staff-tickets/5', '/v1/tickets/5/messages']);
    expect(result.current.data?.messages.map((m) => [m.body, m.fromCustomer, m.mine, m.sentAt])).toEqual([
      ['Down since morning', true, false, '2026-10-01T03:00:00Z'],
      ['Checking', false, true, '2026-10-01T03:30:00Z'],
    ]);
  });

  it('work-order panel shows the same thread', async () => {
    const { result } = renderHook(() => useWorkOrder('5'), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(result.current.data?.messages.map((m) => [m.msg, m.datetime])).toEqual([
      ['Down since morning', '2026-10-01T03:00:00Z'],
      ['Checking', '2026-10-01T03:30:00Z'],
    ]);
  });
});
