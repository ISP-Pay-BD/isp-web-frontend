import { describe, expect, it } from 'vitest';
import {
  CHAT_WAIT_SECONDS,
  STEP_ORDER,
  mergeMessages,
  pollParams,
  retryDelay,
  sendBody,
  sessionSecondsLeft,
  severityTone,
  stepTone,
  takenAction,
  verdictTone,
  type ChatMessage,
  type CustomerRemoteSession,
  type FixWifiRun,
} from '@/features/shared/support-assist/types';
import { helpedRate, runParams } from '@/features/admin/support-assist/hooks/useFixWifiRuns';
import { startRunBody } from '@/features/customer/support-assist/hooks/use-support-assist';
import { getMessage } from '@/i18n';

const msg = (id: number, body = `m${id}`): ChatMessage => ({
  id,
  sessionId: 1,
  senderRole: id % 2 ? 'staff' : 'customer',
  senderName: null,
  kind: 'text',
  body,
  readAt: null,
  createdAt: '2026-12-07 10:00:00',
});

const session: CustomerRemoteSession = {
  id: 1,
  status: 'pending',
  live: true,
  routerUrl: 'http://192.168.0.1/',
  note: null,
  staffName: 'Rahim',
  pairExpiresAt: '2026-12-07 10:10:00',
  expiresAt: null,
  pairedAt: null,
  endedAt: null,
  createdAt: '2026-12-07 10:00:00',
  code: null,
  unread: 0,
};

const run: FixWifiRun = {
  id: 9,
  customerId: 1041,
  customerName: 'A',
  verdict: 'line_down',
  lang: 'en',
  steps: [],
  findings: [],
  actions: [],
  explanation: '',
  explanationSource: 'template',
  durationMs: 10,
  helped: null,
  feedbackComment: null,
  feedbackAt: null,
  createdAt: '2026-12-07 10:00:00',
  actionsTaken: [
    {
      id: 1,
      action: 'router_reboot',
      status: 'pending',
      message: null,
      ticketId: null,
      createdAt: 'x',
    },
    {
      id: 2,
      action: 'router_reboot',
      status: 'success',
      message: null,
      ticketId: null,
      createdAt: 'y',
    },
  ],
};

describe('support assist chat helpers', () => {
  it('merges polled and sent messages without duplicates, in id order', () => {
    const a = [msg(1), msg(3)];
    const merged = mergeMessages(a, [msg(3, 'again'), msg(2), msg(4)]);
    expect(merged.map((m) => m.id)).toEqual([1, 2, 3, 4]);
    expect(merged[2].body).toBe('again');
    expect(mergeMessages(a, [])).toBe(a);
  });

  it('polls at once first, then waits under the client timeout', () => {
    expect(pollParams(0, true)).toEqual({ after_id: 0, wait: 0 });
    expect(pollParams(12, false)).toEqual({ after_id: 12, wait: CHAT_WAIT_SECONDS });
    expect(CHAT_WAIT_SECONDS).toBeLessThan(15);
  });

  it('backs off after failures and caps the delay', () => {
    expect(retryDelay(1)).toBe(2000);
    expect(retryDelay(2)).toBe(4000);
    expect(retryDelay(10)).toBe(30_000);
  });

  it('builds the send body', () => {
    expect(sendBody('  hi ')).toEqual({ body: 'hi' });
    expect(sendBody('123456', 'code')).toEqual({ body: '123456', kind: 'code' });
  });

  it('counts down the pairing window, then the session', () => {
    const now = Date.UTC(2026, 11, 7, 10, 5, 0);
    expect(sessionSecondsLeft(session, now)).toBe(300);
    const paired = { ...session, status: 'paired' as const, expiresAt: '2026-12-07 10:35:00' };
    expect(sessionSecondsLeft(paired, now)).toBe(1800);
    expect(sessionSecondsLeft({ ...paired, live: false }, now)).toBe(0);
  });
});

describe('fix my wi-fi helpers', () => {
  it('maps verdicts, steps and severities to tones', () => {
    expect(verdictTone('ok')).toBe('success');
    expect(verdictTone('unstable')).toBe('warning');
    expect(verdictTone('unknown')).toBe('warning');
    expect(verdictTone('outage')).toBe('danger');
    expect(stepTone('skip')).toBe('neutral');
    expect(stepTone('fail')).toBe('danger');
    expect(severityTone('info')).toBe('info');
  });

  it('shows the latest outcome of an action already taken', () => {
    expect(takenAction(run, 'router_reboot')?.status).toBe('success');
    expect(takenAction(run, 'flush_dns')).toBeUndefined();
  });

  it('lists the six steps in the order they run', () => {
    expect(STEP_ORDER).toEqual(['account', 'area', 'router', 'connection', 'traffic', 'wifi']);
  });

  it('asks for English only when the UI is English', () => {
    expect(startRunBody('en')).toEqual({ lang: 'en' });
    expect(startRunBody('bn')).toEqual({ lang: 'bn' });
  });

  it('builds admin filters and the helped rate', () => {
    expect(runParams({ verdict: '', helped: '' })).toEqual({ page: 1, per_page: 100 });
    expect(runParams({ verdict: 'ok', helped: 'no' }, 2, 25)).toEqual({
      page: 2,
      per_page: 25,
      verdict: 'ok',
      helped: 'no',
    });
    expect(helpedRate(0, 0)).toBeNull();
    expect(helpedRate(3, 1)).toBe(75);
  });

  it('has Bangla for the nav items and key labels', () => {
    for (const key of [
      'nav.customer-fix-wifi',
      'nav.customer-remote-help',
      'nav.fix-wifi-runs',
      'supportAssist.fix.title',
      'supportAssist.chat.typing',
    ]) {
      expect(getMessage('bn', key)).not.toBe(key);
    }
  });
});
