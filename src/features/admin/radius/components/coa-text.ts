import type { CoaResult } from '../types';

type T = (key: string, fallback?: string, vars?: Record<string, string | number>) => string;

/** One line for a toast: what the NAS answered to a Disconnect / CoA. */
export function coaResultText(res: CoaResult, t: T): string {
  switch (res.result) {
    case 'ack':
      return t('admin.radius.coa.ack', 'Done on {n} session(s)', { n: res.sessionsTargeted });
    case 'partial':
      return t('admin.radius.coa.partial', 'Only some sessions answered: {detail}', {
        detail: res.detail,
      });
    case 'no_session':
      return t(
        'admin.radius.coa.noSession',
        'Saved. The user is offline, so it applies at the next login.',
      );
    case 'nak':
      return t('admin.radius.coa.nak', 'The router refused: {detail}', { detail: res.detail });
    default:
      return t('admin.radius.coa.noAnswer', 'The router did not answer: {detail}', {
        detail: res.detail,
      });
  }
}
