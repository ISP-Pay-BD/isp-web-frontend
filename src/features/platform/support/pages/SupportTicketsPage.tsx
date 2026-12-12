'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send, MessageSquare, Plus, Pencil, Trash2, ArrowRightLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { toast } from 'sonner';
import { platformService } from '@/lib/api/services/platform.service';
import { PlatformPageHeader, platformDateTime } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useUrlParam } from '@/hooks/use-url-state';
import { useTranslations } from '@/i18n/locale-context';
import { cn } from '@/lib/utils';
import type { Tone } from '@/components/shared/status-tones';
import type { SupportTicketRow } from '@/features/platform/types';

const PRIORITY_TONE: Record<string, Tone> = { low: 'neutral', medium: 'info', high: 'warning' };

type Translate = ReturnType<typeof useTranslations>;

const statusLabel = (t: Translate, status: SupportTicketRow['status']): string => {
  if (status === 'opened') return t('admin.support.status.opened', 'Open');
  if (status === 'processing') return t('admin.support.status.processing', 'Processing');
  if (status === 'closed') return t('admin.support.status.closed', 'Closed');
  return status;
};

const priorityLabel = (t: Translate, priority: string): string => {
  if (priority === 'low') return t('admin.support.priority.low', 'Low');
  if (priority === 'medium') return t('admin.support.priority.medium', 'Medium');
  if (priority === 'high') return t('admin.support.priority.high', 'High');
  return priority;
};

const PER_PAGE = 20;

export function SupportTicketsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  // The open ticket lives in the URL (?ticket=12): tenant pages link straight to it, and Back returns to the list.
  const [ticketParam, setTicketParam] = useUrlParam('ticket');
  const selectedId = ticketParam || null;
  const setSelectedId = (id: string | null) => setTicketParam(id ?? '');
  const [reply, setReply] = useState('');
  const [closeAfter, setCloseAfter] = useState(false);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [transferIds, setTransferIds] = useState<string[] | null>(null);

  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newTenantId, setNewTenantId] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const [editSubject, setEditSubject] = useState('');
  const [editCategory, setEditCategory] = useState('General');
  const [editPriority, setEditPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [editRemarks, setEditRemarks] = useState('');
  const [editStatus, setEditStatus] = useState<'opened' | 'processing' | 'closed'>('opened');

  const [transferTenantId, setTransferTenantId] = useState('');
  const [transferNote, setTransferNote] = useState('');

  const tenantsQuery = useQuery({
    queryKey: ['platform', 'tenants', 'brief'],
    queryFn: ({ signal }) => platformService.getTenants({ perPage: 100 }, signal),
    enabled: newOpen || Boolean(transferIds),
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'support', 'list', { status, search, page }],
    queryFn: ({ signal }) => platformService.getSupportTickets({ status, search, page, perPage: PER_PAGE }, signal),
    placeholderData: keepPreviousData,
  });

  const detail = useQuery({
    queryKey: ['platform', 'support', 'detail', selectedId],
    queryFn: ({ signal }) => platformService.getSupportTicketDetail(selectedId!, signal),
    enabled: Boolean(selectedId),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, body, close }: { id: string; body: string; close: boolean }) =>
      platformService.replySupportTicket(id, body, close ? 'closed' : undefined),
    onSuccess: (ticket) => {
      toast.success(
        ticket.status === 'closed'
          ? t('platform.support.tickets.replySentClosed', 'Reply sent — ticket closed')
          : t('platform.support.tickets.replySent', 'Reply sent'),
      );
      setReply('');
      setCloseAfter(false);
      queryClient.setQueryData(['platform', 'support', 'detail', ticket.id], ticket);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'dashboard'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: SupportTicketRow['status'] }) => platformService.setSupportTicketStatus(id, next),
    onSuccess: (_, vars) => {
      toast.success(t('platform.support.tickets.marked', 'Ticket marked {status}', { status: statusLabel(t, vars.next).toLowerCase() }));
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'dashboard'] });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      platformService.createSupportTicket({
        subject: newSubject.trim(),
        category: newCategory.trim() || 'General',
        priority: newPriority,
        message: newMessage.trim(),
        tenant_id: newTenantId ? Number(newTenantId) : undefined,
      }),
    onSuccess: () => {
      toast.success(t('platform.support.tickets.created', 'Support ticket created'));
      setNewOpen(false);
      setNewSubject('');
      setNewCategory('General');
      setNewPriority('medium');
      setNewTenantId('');
      setNewMessage('');
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'dashboard'] });
    },
    onError: (err) => handleApiError(err),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      platformService.updateSupportTicket(selectedId!, {
        subject: editSubject.trim(),
        category: editCategory.trim(),
        priority: editPriority,
        remarks: editRemarks.trim(),
        status: editStatus,
      }),
    onSuccess: () => {
      toast.success(t('platform.support.tickets.updated', 'Support ticket updated'));
      setEditOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
    },
    onError: (err) => handleApiError(err),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => platformService.deleteSupportTicket(id),
    onSuccess: (_, id) => {
      toast.success(t('platform.support.tickets.deleted', 'Ticket deleted'));
      setDeleteTarget(null);
      if (selectedId === id) setSelectedId(null);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'dashboard'] });
    },
    onSettled: () => setDeleteTarget(null),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => platformService.bulkDeleteSupportTickets(ids.map(Number)),
    onSuccess: () => {
      toast.success(t('platform.support.tickets.bulkDeleted', 'Selected tickets deleted'));
      if (selectedId && selectedIds.includes(selectedId)) setSelectedId(null);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'dashboard'] });
    },
    onSettled: () => setBulkDeleteOpen(false),
  });

  const transferMutation = useMutation({
    mutationFn: () =>
      platformService.transferSupportTickets({
        ids: (transferIds ?? []).map(Number),
        tenant_id: transferTenantId ? Number(transferTenantId) : undefined,
        note: transferNote.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success(t('platform.support.tickets.transferred', 'Tickets transferred'));
      setTransferIds(null);
      setTransferTenantId('');
      setTransferNote('');
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'support'] });
    },
    onError: (err) => handleApiError(err),
  });

  if (isLoading) return <PageSkeleton variant="table" rows={5} />;
  if (error || !data) {
    return (
      <EmptyState variant="error"
        title={t('platform.support.tickets.loadFailed', 'Failed to load tickets')}
        description={error instanceof Error ? error.message : t('platform.support.tickets.loadFailedDesc', 'Could not retrieve platform support tickets.')}
        actionLabel={t('admin.customers.list.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const { summary } = data;
  const ticket = detail.data;

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.support.tickets.title', 'Tenant Support Tickets')}
        subtitle={t('platform.support.tickets.subtitle', 'Tickets raised by ISP admins to the platform team')}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('common.crumb.support_tickets', 'Support Tickets') },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 ? (
              <>
                <Button size="sm" variant="outline" onClick={() => setTransferIds(selectedIds)}>
                  <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" />
                  {t('platform.support.tickets.transferSelected', 'Transfer ({n})', { n: selectedIds.length })}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {t('platform.support.tickets.deleteSelected', 'Delete ({n})', { n: selectedIds.length })}
                </Button>
              </>
            ) : null}
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> {t('platform.support.tickets.newTicket', 'New Ticket')}
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border/60 py-3 text-sm">
        <p>
          <span className="font-semibold tabular-nums text-foreground">{summary.total}</span>{' '}
          <span className="text-muted-foreground">{t('platform.support.tickets.statTotal', 'total tickets')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-primary">{summary.opened}</span>{' '}
          <span className="text-muted-foreground">{t('platform.support.tickets.statOpen', 'open')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-amber-500">{summary.processing}</span>{' '}
          <span className="text-muted-foreground">{t('platform.support.tickets.statProcessing', 'processing')}</span>
        </p>
        <p>
          <span className="font-semibold tabular-nums text-rose-500">{summary.high}</span>{' '}
          <span className="text-muted-foreground">{t('platform.support.tickets.statHigh', 'high priority, not closed')}</span>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className={cn('border-border/60 bg-card lg:col-span-5 shadow-xs overflow-hidden', selectedId && 'hidden lg:block')}>
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border/40 bg-muted/20">
            {data.items.length > 0 ? (
              <input
                type="checkbox"
                aria-label={t('common.selectAll', 'Select all')}
                checked={data.items.length > 0 && data.items.every((tk) => selectedIds.includes(tk.id))}
                onChange={(e) => {
                  setSelectedIds(e.target.checked ? data.items.map((tk) => tk.id) : []);
                }}
                className="h-4 w-4 rounded border-input shrink-0"
              />
            ) : null}
            <input
              type="search"
              placeholder={t('platform.support.tickets.search', 'Search subject or tenant...')}
              aria-label={t('platform.support.tickets.search', 'Search subject or tenant...')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-md border border-border/70 bg-background px-3 text-sm"
            />
            <select
              aria-label={t('platform.support.tickets.filterStatus', 'Filter by status')}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-md border border-border/70 bg-background px-2 text-sm"
            >
              <option value="">{t('platform.support.tickets.all', 'All')}</option>
              <option value="opened">{statusLabel(t, 'opened')}</option>
              <option value="processing">{statusLabel(t, 'processing')}</option>
              <option value="closed">{statusLabel(t, 'closed')}</option>
            </select>
          </div>
          <CardContent className="p-0 divide-y divide-border/40 max-h-[620px] overflow-y-auto">
            {data.items.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">{t('platform.support.tickets.noMatch', 'No tickets match.')}</p>
            ) : (
              data.items.map((tk) => (
                <div
                  key={tk.id}
                  className={`flex items-start gap-2.5 p-4 hover:bg-muted/50 transition-colors ${
                    selectedId === tk.id ? 'bg-primary/5 border-l-4 border-l-primary' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={tk.subject}
                    checked={selectedIds.includes(tk.id)}
                    onChange={(e) => {
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, tk.id] : prev.filter((item) => item !== tk.id),
                      );
                    }}
                    className="mt-1 h-4 w-4 rounded border-input shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedId(tk.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className={`text-sm text-foreground line-clamp-1 ${tk.viewed ? 'font-medium' : 'font-bold'}`}>{tk.subject}</div>
                      <Badge variant="outline" tone={PRIORITY_TONE[tk.priority]} className="text-xs font-mono capitalize shrink-0">
                        {priorityLabel(t, tk.priority)}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{tk.tenantName ?? tk.requesterName ?? t('platform.support.tickets.unknown', 'Unknown')}</span> · {tk.category}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2 pt-1">
                      <Badge variant="secondary" className="text-xs font-mono">
                        {statusLabel(t, tk.status)}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono">{platformDateTime(tk.createdAt)}</span>
                    </div>
                  </button>
                </div>
              ))
            )}
          </CardContent>
          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-border/40 p-2 text-xs">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                {t('common.previous', 'Previous')}
              </Button>
              <span className="text-muted-foreground">
                {data.page} / {data.totalPages}
              </span>
              <Button size="sm" variant="ghost" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                {t('common.next', 'Next')}
              </Button>
            </div>
          ) : null}
        </Card>

        <Card className={cn('border-border/60 bg-card lg:col-span-7 shadow-xs', !selectedId && 'hidden lg:block')}>
          <CardContent className="p-5">
            {selectedId ? (
              <Button variant="ghost" size="sm" className="-ml-2 mb-3 h-10 gap-1.5 lg:hidden" onClick={() => setSelectedId(null)}>
                <ArrowLeft className="h-4 w-4" /> {t('platform.support.tickets.allTickets', 'All tickets')}
              </Button>
            ) : null}
            {!selectedId ? (
              <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
                <div className="p-4 rounded-full bg-muted/50 mb-3">
                  <MessageSquare className="h-8 w-8 opacity-60 text-primary" />
                </div>
                <p className="font-bold text-sm text-foreground">{t('platform.support.tickets.noneSelected', 'No Ticket Selected')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('platform.support.tickets.noneSelectedHint', 'Select a ticket to review the thread and respond.')}</p>
              </div>
            ) : detail.isLoading ? (
              <PageSkeleton variant="table" rows={3} />
            ) : detail.isError || !ticket ? (
              <EmptyState variant="error"
                title={t('platform.support.tickets.detailLoadFailed', 'Could not load this ticket')}
                description={detail.error instanceof Error ? detail.error.message : undefined}
                actionLabel={t('admin.customers.list.retry', 'Retry')}
                onAction={() => detail.refetch()}
              />
            ) : (
              <div className="space-y-4">
                <div className="border-b border-border/40 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-foreground">{ticket.subject}</h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" tone={PRIORITY_TONE[ticket.priority]} className="text-xs capitalize font-mono">
                        {priorityLabel(t, ticket.priority)}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 px-2.5 text-xs"
                        onClick={() => {
                          setEditSubject(ticket.subject);
                          setEditCategory(ticket.category);
                          setEditPriority(ticket.priority);
                          setEditRemarks(ticket.remarks ?? '');
                          setEditStatus(ticket.status);
                          setEditOpen(true);
                        }}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" /> {t('common.edit', 'Edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 px-2.5 text-xs"
                        onClick={() => setTransferIds([ticket.id])}
                      >
                        <ArrowRightLeft className="mr-1 h-3.5 w-3.5" /> {t('platform.support.tickets.transfer', 'Transfer')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-9 w-9 p-0 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(ticket.id)}
                        aria-label={t('common.delete', 'Delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <select
                        aria-label={t('platform.support.tickets.ticketStatus', 'Ticket status')}
                        value={ticket.status}
                        disabled={statusMutation.isPending}
                        onChange={(e) => statusMutation.mutate({ id: ticket.id, next: e.target.value as SupportTicketRow['status'] })}
                        className="h-10 rounded-md border border-border/70 bg-background px-2 text-sm"
                      >
                        <option value="opened">{statusLabel(t, 'opened')}</option>
                        <option value="processing">{statusLabel(t, 'processing')}</option>
                        <option value="closed">{statusLabel(t, 'closed')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {ticket.tenantId ? (
                      <Link href={`/platform/tenants/${ticket.tenantId}`} className="font-semibold text-foreground hover:underline">
                        {ticket.tenantName}
                      </Link>
                    ) : (
                      <strong className="text-foreground">{ticket.tenantName ?? ticket.requesterName}</strong>
                    )}
                    {ticket.requesterEmail ? ` · ${ticket.requesterEmail}` : ''}
                    {ticket.requesterPhone ? ` · ${ticket.requesterPhone}` : ''} · {t('platform.support.tickets.ticketNo', 'Ticket #{id}', { id: ticket.id })} · {ticket.category}
                  </div>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {ticket.messages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('platform.support.tickets.noMessages', 'No messages in this thread yet.')}</p>
                  ) : (
                    ticket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3.5 text-xs space-y-1.5 border leading-relaxed ${
                          m.senderRole === 'platform'
                            ? 'bg-primary/10 border-primary/20 ml-8 text-foreground'
                            : 'bg-muted/40 border-border/60 mr-8 text-foreground'
                        }`}
                      >
                        <div className="flex justify-between items-center font-bold">
                          <span className={m.senderRole === 'platform' ? 'text-primary' : 'text-foreground'}>{m.senderName}</span>
                          <span className="text-xs text-muted-foreground font-mono">{m.sentAt}</span>
                        </div>
                        <p className="whitespace-pre-line">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>

                {ticket.status !== 'closed' ? (
                  <div className="space-y-3 pt-3 border-t border-border/40">
                    <Textarea
                      placeholder={t('platform.support.tickets.replyPlaceholder', 'Write a reply to the tenant…')}
                      aria-label={t('platform.support.tickets.replyPlaceholder', 'Write a reply to the tenant…')}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={3}
                      className="text-xs bg-muted/20"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input type="checkbox" checked={closeAfter} onChange={(e) => setCloseAfter(e.target.checked)} />
                        {t('platform.support.tickets.closeAfter', 'Close ticket after replying')}
                      </label>
                      <Button
                        size="sm"
                        disabled={!reply.trim() || replyMutation.isPending}
                        onClick={() => replyMutation.mutate({ id: ticket.id, body: reply.trim(), close: closeAfter })}
                        className="bg-primary hover:bg-primary/90 font-semibold text-xs gap-1.5"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {replyMutation.isPending ? t('platform.support.tickets.sending', 'Sending…') : t('platform.support.tickets.send', 'Send reply')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-border/40 pt-3 text-xs text-muted-foreground">
                    {t('platform.support.tickets.closedNote', 'This ticket is closed. Reopen it with the status menu to reply.')}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* New Ticket Dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('platform.support.tickets.newTicket', 'New Ticket')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t('platform.support.tickets.subject', 'Subject *')}</Label>
              <Input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.category', 'Category *')}</Label>
              <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.priority', 'Priority *')}</Label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="low">{priorityLabel(t, 'low')}</option>
                <option value="medium">{priorityLabel(t, 'medium')}</option>
                <option value="high">{priorityLabel(t, 'high')}</option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t('platform.support.tickets.tenantOptional', 'Tenant / ISP (Optional)')}</Label>
              <select
                value={newTenantId}
                onChange={(e) => setNewTenantId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">{t('platform.support.tickets.platformDefault', 'Platform / Current')}</option>
                {(tenantsQuery.data?.items ?? []).map((ten) => (
                  <option key={ten.id} value={ten.id}>
                    {ten.name} ({ten.slug})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t('platform.support.tickets.message', 'Message *')}</Label>
              <Textarea rows={4} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewOpen(false)}>{t('common.cancel', 'Cancel')}</Button>
            <Button
              disabled={!newSubject.trim() || !newMessage.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? t('common.saving', 'Saving...') : t('common.create', 'Create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Ticket Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('platform.support.tickets.editTitle', 'Edit Ticket')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t('platform.support.tickets.subject', 'Subject *')}</Label>
              <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.category', 'Category *')}</Label>
              <Input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.priority', 'Priority *')}</Label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="low">{priorityLabel(t, 'low')}</option>
                <option value="medium">{priorityLabel(t, 'medium')}</option>
                <option value="high">{priorityLabel(t, 'high')}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{t('admin.customers.list.statusLabel', 'Status')}</Label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'opened' | 'processing' | 'closed')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="opened">{statusLabel(t, 'opened')}</option>
                <option value="processing">{statusLabel(t, 'processing')}</option>
                <option value="closed">{statusLabel(t, 'closed')}</option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t('platform.support.tickets.remarks', 'Internal Remarks')}</Label>
              <Textarea rows={3} value={editRemarks} onChange={(e) => setEditRemarks(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t('common.cancel', 'Cancel')}</Button>
            <Button disabled={!editSubject.trim() || updateMutation.isPending} onClick={() => updateMutation.mutate()}>
              {updateMutation.isPending ? t('common.saving', 'Saving...') : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Ticket Dialog */}
      <Dialog open={Boolean(transferIds)} onOpenChange={(o) => !o && setTransferIds(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('platform.support.tickets.transferTitle', 'Transfer Ticket(s)')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.targetTenant', 'Target Tenant / ISP')}</Label>
              <select
                value={transferTenantId}
                onChange={(e) => setTransferTenantId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">{t('platform.support.tickets.selectTenant', 'Keep current tenant')}</option>
                {(tenantsQuery.data?.items ?? []).map((ten) => (
                  <option key={ten.id} value={ten.id}>
                    {ten.name} ({ten.slug})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{t('platform.support.tickets.transferNote', 'Transfer note / remarks')}</Label>
              <Textarea rows={2} value={transferNote} onChange={(e) => setTransferNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferIds(null)}>{t('common.cancel', 'Cancel')}</Button>
            <Button disabled={transferMutation.isPending} onClick={() => transferMutation.mutate()}>
              {transferMutation.isPending ? t('common.saving', 'Saving...') : t('platform.support.tickets.transfer', 'Transfer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t('platform.support.tickets.deleteTitle', 'Delete ticket?')}
        description={t('platform.support.tickets.deleteDesc', 'This ticket and all its replies will be permanently deleted.')}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget); }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={t('platform.support.tickets.bulkDeleteTitle', 'Delete selected tickets?')}
        description={t('platform.support.tickets.bulkDeleteDesc', 'Delete {n} selected tickets permanently?', { n: selectedIds.length })}
        confirmLabel={t('common.delete', 'Delete')}
        destructive
        onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
      />
    </div>
  );
}
