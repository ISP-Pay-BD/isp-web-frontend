'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { utcMs } from '@/features/admin/remote-access/types';
import type { ChatMessage, ChatRole } from './types';

function clock(value: string): string {
  const ms = utcMs(value);
  if (ms == null) return '';
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export interface ChatThreadProps {
  viewer: Exclude<ChatRole, 'system'>;
  messages: ChatMessage[];
  peerTyping: boolean;
  live: boolean;
  error?: boolean;
  onSend: (body: string) => Promise<void>;
  onTyping: () => void;
  className?: string;
  /** No composer: the viewer may follow the chat but not write in it. */
  readOnly?: boolean;
}

/** Message list + composer shared by the staff panel and the customer page. */
export function ChatThread({
  viewer,
  messages,
  peerTyping,
  live,
  error,
  onSend,
  onTyping,
  className,
  readOnly,
}: ChatThreadProps) {
  const { t } = useLocale();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, peerTyping]);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await onSend(body);
      setDraft('');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSending(false);
    }
  };

  const peerLabel =
    viewer === 'staff'
      ? t('supportAssist.chat.customer', 'Customer')
      : t('supportAssist.chat.support', 'Support');

  return (
    <div
      className={cn('border-border/70 bg-background flex flex-col rounded-lg border', className)}
    >
      <div
        ref={listRef}
        className="max-h-80 min-h-40 flex-1 space-y-2 overflow-y-auto p-3"
        aria-live="polite"
        aria-label={t('supportAssist.chat.messages', 'Chat messages')}
      >
        {messages.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-xs">
            {t('supportAssist.chat.empty', 'No messages yet. Say hello.')}
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderRole === viewer;
            const isCode = m.kind === 'code';
            return (
              <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-xl px-3 py-2 text-sm shadow-xs',
                    mine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                  )}
                >
                  {!mine ? (
                    <p className="mb-0.5 text-xs font-medium opacity-70">
                      {m.senderName ?? peerLabel}
                    </p>
                  ) : null}
                  {isCode ? (
                    <p className="flex items-center gap-1.5 font-mono text-lg font-semibold tracking-widest">
                      <KeyRound className="h-4 w-4" aria-hidden />
                      {m.body}
                    </p>
                  ) : (
                    <p className="break-words whitespace-pre-wrap">{m.body}</p>
                  )}
                  <p className="mt-0.5 text-right text-xs tabular-nums opacity-60">
                    {clock(m.createdAt)}
                    {mine && m.readAt ? ` · ${t('supportAssist.chat.seen', 'Seen')}` : ''}
                  </p>
                </div>
              </div>
            );
          })
        )}
        {peerTyping ? (
          <p className="text-muted-foreground text-xs italic">
            {t('supportAssist.chat.typing', '{name} is typing…', { name: peerLabel })}
          </p>
        ) : null}
      </div>
      {error ? (
        <p className="text-destructive border-border/70 border-t px-3 py-1.5 text-xs">
          {t('supportAssist.chat.reconnecting', 'Connection lost, reconnecting…')}
        </p>
      ) : null}
      {readOnly ? null : live ? (
        <form onSubmit={submit} className="border-border/70 flex items-end gap-2 border-t p-2">
          <Textarea
            value={draft}
            maxLength={1000}
            rows={1}
            className="max-h-28 min-h-9 resize-none"
            placeholder={t('supportAssist.chat.placeholder', 'Type a message…')}
            aria-label={t('supportAssist.chat.placeholder', 'Type a message…')}
            onChange={(e) => {
              setDraft(e.target.value);
              onTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending || draft.trim() === ''}
            aria-label={t('supportAssist.chat.send', 'Send')}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <p className="text-muted-foreground border-border/70 border-t px-3 py-2 text-center text-xs">
          {t(
            'supportAssist.chat.closed',
            'This session has ended. The chat is kept for the record.',
          )}
        </p>
      )}
    </div>
  );
}
