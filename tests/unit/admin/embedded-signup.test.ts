import { describe, expect, it } from 'vitest';
import { parseSignupMessage } from '@/features/admin/whatsapp/lib/embedded-signup';

describe('Meta embedded signup message', () => {
  it('reads waba / phone ids from a FINISH event (string or object)', () => {
    const msg = { type: 'WA_EMBEDDED_SIGNUP', event: 'FINISH', data: { waba_id: '555', phone_number_id: 1098 } };
    expect(parseSignupMessage(msg)).toEqual({ waba_id: '555', phone_number_id: '1098' });
    expect(parseSignupMessage(JSON.stringify(msg))).toEqual({ waba_id: '555', phone_number_id: '1098' });
  });

  it('ignores other events and junk', () => {
    expect(parseSignupMessage({ type: 'WA_EMBEDDED_SIGNUP', event: 'CANCEL', data: {} })).toBeNull();
    expect(parseSignupMessage({ type: 'OTHER', event: 'FINISH', data: {} })).toBeNull();
    expect(parseSignupMessage('not json')).toBeNull();
    expect(parseSignupMessage(null)).toBeNull();
  });
});
