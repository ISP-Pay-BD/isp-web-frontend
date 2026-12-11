'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useLocale } from '@/i18n/locale-context';
import { ChatThread } from '@/features/shared/support-assist/ChatThread';
import { useChatStream } from '@/features/shared/support-assist/useChatStream';
import type { RemoteSession } from '../types';
import { Can } from '@/components/shared';
import { useCan } from '@/lib/permissions';

/** Staff side of the live chat with the customer, inside a live remote session panel. */
export function RemoteChatPanel({
  session,
  code,
}: {
  session: RemoteSession;
  code: string | null;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(true);
  const can = useCan();
  const allowed = can('SupportAssist.View');
  const chat = useChatStream(
    allowed && session.customerId != null && open
      ? `/v1/support-assist/remote/${session.id}`
      : null,
  );

  if (!allowed) return null;

  if (session.customerId == null) {
    return (
      <p className="text-muted-foreground mt-4 text-xs">
        {t('supportAssist.staff.noCustomer', 'Link a customer to the session to chat with them.')}
      </p>
    );
  }

  const shareCode = async () => {
    if (!code) return;
    try {
      await chat.send(code, 'code');
      toast.success(t('supportAssist.staff.codeShared', 'Code sent to the customer'));
    } catch (err) {
      handleApiError(err);
    }
  };

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <MessageSquare className="mr-1.5 h-4 w-4" />
          {open
            ? t('supportAssist.staff.hideChat', 'Hide chat')
            : t('supportAssist.staff.showChat', 'Chat with the customer')}
        </Button>
        {open && code && session.status === 'pending' ? (
          <Can code="SupportAssist.Start">
            <Button variant="outline" size="sm" onClick={shareCode}>
              <KeyRound className="mr-1.5 h-4 w-4" />
              {t('supportAssist.staff.shareCode', 'Send code in chat')}
            </Button>
          </Can>
        ) : null}
      </div>
      {open ? (
        <ChatThread
          viewer="staff"
          messages={chat.messages}
          peerTyping={chat.peerTyping}
          live={chat.live}
          error={chat.error}
          onSend={(body) => chat.send(body)}
          onTyping={chat.typing}
        />
      ) : null}
    </div>
  );
}
