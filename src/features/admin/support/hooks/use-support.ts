'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { getAuthUserId } from '@/lib/api/auth-utils';
import { mapTicket, mapTicketDetail, mapTicketStats, type TicketPriority, type TicketStatus } from '../types';

export const supportKeys = {
  list: (params: Record<string, unknown>) => ['admin', 'support', 'list', params] as const,
  detail: (id: string) => ['admin', 'support', 'ticket', id] as const,
};

export interface TicketListParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  priority?: string;
}

/** The tenant's ticket desk: own + assigned tickets (customer tickets are assigned to their ISP). */
export function useSupportTickets({ page, pageSize, search, status, priority }: TicketListParams) {
  const params = {
    page,
    per_page: pageSize,
    q: search || undefined,
    status: status && status !== 'all' ? status : undefined,
    priority: priority && priority !== 'all' ? priority : undefined,
  };
  return useQuery({
    queryKey: supportKeys.list(params),
    queryFn: async ({ signal }) => {
      const res = await http.getPage<unknown>('/v1/staff-tickets', params, { signal });
      return { items: res.items.map(mapTicket), meta: res.meta, stats: mapTicketStats(res.raw.stats) };
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * `GET /staff-tickets/{id}` is the flat ticket row; its replies are on
 * `/tickets/{id}/messages` and the opening message is `body`.
 */
export async function fetchStaffTicket(id: string, signal?: AbortSignal) {
  const [ticket, replies] = await Promise.all([
    http.get<Record<string, unknown>>(`/v1/staff-tickets/${id}`, undefined, signal),
    http.get<Record<string, unknown>[]>(`/v1/tickets/${id}/messages`, undefined, signal),
  ]);
  const me = String(getAuthUserId());
  const thread = replies.map((m) => ({
    id: m.id,
    sender: m.author_user_id,
    sender_name: m.sender_name,
    // Data, not permission: who wrote the message.
    from_customer: m.author_role === 'customer' || m.author_role === 'user',
    mine: String(m.author_user_id) === me,
    msg: m.body,
    sent_at: m.created_at,
    datetime: m.created_at,
  }));
  const opening = ticket.body
    ? [{ id: 'opening', from_customer: Boolean(ticket.customer_id), mine: false, msg: ticket.body, sent_at: ticket.created_at, datetime: ticket.created_at }]
    : [];
  return { ...ticket, messages: [...opening, ...thread] };
}

export function useSupportTicket(id: string) {
  return useQuery({
    queryKey: supportKeys.detail(id),
    queryFn: async ({ signal }) => mapTicketDetail(await fetchStaffTicket(id, signal)),
    enabled: Boolean(id),
  });
}

export interface CreateTicketInput {
  subject: string;
  category: string;
  priority: TicketPriority;
  message: string;
  customerId?: string;
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTicketInput) =>
      mapTicket(
        await http.post<unknown>('/v1/staff-tickets', {
          subject: input.subject,
          category: input.category,
          priority: input.priority,
          message: input.message,
          customer_id: input.customerId || undefined,
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'support', 'list'] }),
  });
}

export function useReplyTicket(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => http.post(`/v1/staff-tickets/${id}/message`, { message }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: supportKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['admin', 'support', 'list'] });
    },
  });
}

export function useTicketStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: TicketStatus) => http.post(`/v1/staff-tickets/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: supportKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['admin', 'support', 'list'] });
    },
  });
}

export function useTransferTicket(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (employeeIds: string[]) =>
      http.post('/v1/staff-tickets/transfer', {
        ticket_ids: [Number(id)],
        employee_ids: employeeIds.map(Number),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: supportKeys.detail(id) });
      qc.invalidateQueries({ queryKey: ['admin', 'support', 'list'] });
    },
  });
}
