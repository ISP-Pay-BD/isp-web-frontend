export interface SignupSession {
  waba_id?: string;
  phone_number_id?: string;
}

/** Parse a `WA_EMBEDDED_SIGNUP` FINISH message posted by the Meta signup popup. */
export function parseSignupMessage(data: unknown): SignupSession | null {
  let d: unknown = data;
  if (typeof d === 'string') {
    try {
      d = JSON.parse(d);
    } catch {
      return null;
    }
  }
  if (!d || typeof d !== 'object') return null;
  const m = d as { type?: string; event?: string; data?: Record<string, unknown> };
  if (m.type !== 'WA_EMBEDDED_SIGNUP' || m.event !== 'FINISH' || !m.data) return null;
  const pick = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : undefined);
  return { waba_id: pick(m.data.waba_id), phone_number_id: pick(m.data.phone_number_id) };
}
