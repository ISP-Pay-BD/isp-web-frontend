'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { http } from '@/lib/api/client';
import { camelizeKeys } from '@/lib/api/case';
import {
  mergeMessages,
  pollParams,
  retryDelay,
  sendBody,
  type ChatMessage,
  type ChatPoll,
} from './types';

const TYPING_EVERY_MS = 3000;

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(id);
      resolve();
    });
  });
}

/**
 * Live chat over long-poll. `basePath` is the session's chat root, e.g.
 * `/v1/support-assist/remote/12` (staff) or `/v1/support-assist/my/remote-sessions/12`
 * (customer); `null` pauses it.
 */
export function useChatStream(basePath: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peerTyping, setPeerTyping] = useState(false);
  const [live, setLive] = useState(true);
  const [status, setStatus] = useState<ChatPoll['sessionStatus'] | null>(null);
  const [error, setError] = useState(false);
  const lastTyping = useRef(0);

  useEffect(() => {
    if (!basePath) return;
    const ctrl = new AbortController();
    setMessages([]);
    setPeerTyping(false);
    setLive(true);
    setStatus(null);
    setError(false);
    let lastId = 0;

    (async () => {
      let first = true;
      let failures = 0;
      while (!ctrl.signal.aborted) {
        try {
          const res = camelizeKeys<ChatPoll>(
            await http.get<unknown>(`${basePath}/messages`, pollParams(lastId, first), ctrl.signal),
          );
          first = false;
          failures = 0;
          setError(false);
          if (res.messages.length > 0) {
            setMessages((m) => mergeMessages(m, res.messages));
            lastId = res.lastId;
          }
          setPeerTyping(res.peerTyping);
          setLive(res.live);
          setStatus(res.sessionStatus);
          // An ended session gets no new messages: stop polling.
          if (!res.live) break;
        } catch {
          if (ctrl.signal.aborted) break;
          failures += 1;
          setError(true);
          await sleep(retryDelay(failures), ctrl.signal);
        }
      }
    })();

    return () => ctrl.abort();
  }, [basePath]);

  const send = useCallback(
    async (body: string, kind?: 'text' | 'code') => {
      if (!basePath) return;
      const msg = camelizeKeys<ChatMessage>(
        await http.post<unknown>(`${basePath}/messages`, sendBody(body, kind)),
      );
      setMessages((m) => mergeMessages(m, [msg]));
    },
    [basePath],
  );

  const typing = useCallback(() => {
    if (!basePath) return;
    const now = Date.now();
    if (now - lastTyping.current < TYPING_EVERY_MS) return;
    lastTyping.current = now;
    void http.post<unknown>(`${basePath}/typing`, {}).catch(() => undefined);
  }, [basePath]);

  return { messages, peerTyping, live, status, error, send, typing };
}
