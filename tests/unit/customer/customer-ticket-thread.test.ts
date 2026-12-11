import { beforeEach, describe, expect, it, vi } from 'vitest';

const httpMocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/api/client')>();
  return { ...mod, http: httpMocks };
});
vi.mock('@/lib/api/auth-utils', () => ({ getAuthUserId: () => 42 }));

import { customerService } from '@/lib/api/services/customer.service';

describe('customer ticket thread (Rust GET /tickets/{id} + /messages)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the ticket body first, then the replies', async () => {
    httpMocks.get.mockImplementation(async (url: string) =>
      url.endsWith('/messages')
        ? [{ id: 9, ticket_id: 5, author_user_id: 2, author_role: 'admin', body: 'Checking', created_at: '2026-10-01T03:30:00Z' }]
        : { id: 5, subject: 'No internet', body: 'Down since morning', status: 'in_progress', priority: 'high', created_at: '2026-10-01T03:00:00Z' },
    );

    const ticket = await customerService.getTicket('5');

    expect(httpMocks.get.mock.calls.map((c) => c[0])).toEqual(['/v1/tickets/5', '/v1/tickets/5/messages']);
    expect(ticket.messages.map((m) => [m.body, m.fromMe, m.sentAt])).toEqual([
      ['Down since morning', true, '2026-10-01T03:00:00Z'],
      ['Checking', false, '2026-10-01T03:30:00Z'],
    ]);
  });
});
