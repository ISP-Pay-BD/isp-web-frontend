import type { Tone } from '@/components/shared/status-tones';
import { utcMs } from '@/features/admin/remote-access/types';

/** Long-poll wait in seconds; stays under the 15 s HTTP client timeout. */
export const CHAT_WAIT_SECONDS = 10;

export type ChatRole = 'staff' | 'customer' | 'system';

export interface ChatMessage {
  id: number;
  sessionId: number;
  senderRole: ChatRole;
  senderName: string | null;
  kind: 'text' | 'code' | 'system';
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface ChatPoll {
  messages: ChatMessage[];
  peerTyping: boolean;
  live: boolean;
  sessionStatus: 'requested' | 'pending' | 'paired' | 'ended' | 'expired';
  lastId: number;
}

export interface CustomerRemoteSession {
  id: number;
  status: 'requested' | 'pending' | 'paired' | 'ended' | 'expired';
  live: boolean;
  routerUrl: string;
  note: string | null;
  staffName: string | null;
  /** Staff member who opened the router last. */
  viewerName?: string | null;
  pairExpiresAt: string;
  expiresAt: string | null;
  pairedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  code: string | null;
  unread: number;
}

export type Verdict = 'account' | 'outage' | 'provider' | 'line_down' | 'unstable' | 'unknown' | 'ok';
export type StepStatus = 'ok' | 'warn' | 'fail' | 'skip';
export type FixAction =
  'pppoe_reconnect' | 'router_reboot' | 'flush_dns' | 'pay_bill' | 'open_ticket';

export interface DiagStep {
  key: 'account' | 'connection' | 'traffic' | 'router' | 'wifi' | 'area';
  status: StepStatus;
  summary: string;
}

export interface Finding {
  code: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
}

export interface SuggestedAction {
  action: FixAction;
  kind: 'run' | 'link';
  href: string | null;
  primary: boolean;
}

export interface RunAction {
  id: number;
  action: FixAction;
  status: 'success' | 'pending' | 'failed' | 'link';
  message: string | null;
  ticketId: number | null;
  createdAt: string;
}

export interface FixWifiRun {
  id: number;
  customerId: number;
  customerName: string | null;
  verdict: Verdict;
  lang: 'bn' | 'en';
  steps: DiagStep[];
  findings: Finding[];
  actions: SuggestedAction[];
  explanation: string;
  explanationSource: 'ai' | 'template';
  durationMs: number;
  helped: boolean | null;
  feedbackComment: string | null;
  feedbackAt: string | null;
  createdAt: string;
  actionsTaken: RunAction[];
}

export interface ActionResult {
  action: FixAction;
  status: 'success' | 'pending' | 'failed' | 'link';
  message: string;
  steps: string[];
  ticketId: number | null;
  href: string | null;
}

export interface AdminRunPage {
  items: FixWifiRun[];
  total: number;
  page: number;
  perPage: number;
  stats: {
    total30d: number;
    helpedYes: number;
    helpedNo: number;
    byVerdict: { verdict: Verdict; count: number }[];
  };
}

/** The order the diagnosis steps are shown in while the check runs. */
export const STEP_ORDER: DiagStep['key'][] = [
  'account',
  'area',
  'router',
  'connection',
  'traffic',
  'wifi',
];

/** Adds new messages, drops duplicates (own send + poll), keeps id order. */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  if (incoming.length === 0) return current;
  const byId = new Map<number, ChatMessage>();
  for (const m of current) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

/** Query for the next poll: the first one returns at once, later ones wait. */
export function pollParams(afterId: number, first: boolean) {
  return { after_id: afterId, wait: first ? 0 : CHAT_WAIT_SECONDS };
}

/** Back-off after failed polls: 2 s, 4 s, 8 s … capped at 30 s. */
export function retryDelay(failures: number): number {
  return Math.min(30_000, 1000 * 2 ** Math.max(1, failures));
}

export function sendBody(body: string, kind?: 'text' | 'code') {
  return kind ? { body: body.trim(), kind } : { body: body.trim() };
}

export function verdictTone(v: Verdict): Tone {
  switch (v) {
    case 'ok':
      return 'success';
    case 'unstable':
    case 'unknown':
      return 'warning';
    case 'account':
    case 'outage':
    case 'provider':
    case 'line_down':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function stepTone(s: StepStatus): Tone {
  return s === 'ok' ? 'success' : s === 'warn' ? 'warning' : s === 'fail' ? 'danger' : 'neutral';
}

export function severityTone(s: Finding['severity']): Tone {
  return s === 'critical' ? 'danger' : s === 'warning' ? 'warning' : 'info';
}

/** Has this run already used the action (so its button shows the outcome)? */
export function takenAction(run: FixWifiRun, action: FixAction): RunAction | undefined {
  return [...run.actionsTaken].reverse().find((a) => a.action === action);
}

/** Seconds until the pairing window (pending) or the session (paired) closes. */
export function sessionSecondsLeft(s: CustomerRemoteSession, now = Date.now()): number {
  const deadline = s.status === 'paired' ? utcMs(s.expiresAt) : utcMs(s.pairExpiresAt);
  if (deadline == null || !s.live) return 0;
  return Math.max(0, Math.floor((deadline - now) / 1000));
}
