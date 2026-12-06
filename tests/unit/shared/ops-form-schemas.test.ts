import { describe, expect, it } from 'vitest';
import { billHeaderSchema, clientFormSchema, invoiceHeaderSchema } from '@/features/admin/bandwidth/schemas';
import { acsDeviceSchema, depositFormSchema, isPppType, nocFormSchema, vpnFormSchema } from '@/features/admin/isp-ops/schemas/net-ops.schema';

const messages = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

const client = {
  customerName: 'POP A',
  customerCode: '',
  contactPerson: 'Rahim',
  email: '',
  mobileNumber: '01700000000',
  phoneNumber: '',
  popStatus: 'Active' as const,
  referenceBy: '',
  address: '',
  nttnInfo: '',
  scrId: '',
  activationDate: '2026-12-01',
  popName: '',
  username: 'popa',
  password: 'secret',
  confirmPassword: 'secret',
  ips: '',
  vlans: [{ name: '', ip: '' }],
};

describe('bandwidth client schema', () => {
  it('accepts a complete new client', () => {
    expect(clientFormSchema(false).safeParse(client).success).toBe(true);
  });

  it('requires the password on create but not on edit', () => {
    const blank = { ...client, password: '', confirmPassword: '' };
    expect(messages(clientFormSchema(false).safeParse(blank)).password).toBe('Password is required');
    expect(clientFormSchema(true).safeParse(blank).success).toBe(true);
  });

  it('rejects mismatched passwords and a bad email', () => {
    const r = messages(clientFormSchema(true).safeParse({ ...client, confirmPassword: 'other', email: 'nope' }));
    expect(r.confirmPassword).toBe('Password and Confirm Password do not match');
    expect(r.email).toBe('Enter a valid email');
  });

  it('requires the mandatory contact fields', () => {
    const r = messages(clientFormSchema(true).safeParse({ ...client, customerName: ' ', contactPerson: '', mobileNumber: '', username: '' }));
    expect(Object.keys(r).sort()).toEqual(['contactPerson', 'customerName', 'mobileNumber', 'username']);
  });
});

describe('bandwidth bill / invoice header schemas', () => {
  const bill = {
    providerId: '3',
    invoiceNumber: '',
    billingDate: '2026-12-01',
    paymentStatus: 'Due' as const,
    discount: '',
    paidNumber: '100.50',
    paymentMethod: '',
    paidBy: '',
    receivedBy: '',
    remarks: '',
  };

  it('needs a provider and non-negative amounts', () => {
    expect(billHeaderSchema.safeParse(bill).success).toBe(true);
    const r = messages(billHeaderSchema.safeParse({ ...bill, providerId: '', discount: '-1', paidNumber: 'abc' }));
    expect(r).toMatchObject({ providerId: 'Select a provider', discount: 'Enter 0 or a positive amount', paidNumber: 'Enter 0 or a positive amount' });
  });

  it('needs a client on invoices', () => {
    expect(messages(invoiceHeaderSchema.safeParse({ clientId: '', requisitionDate: '2026-12-01', deadline: '', remarks: '' })).clientId).toBe('Select a client');
  });
});

describe('isp-ops dialog schemas', () => {
  it('validates deposits (customer on create, amount, method, no future date)', () => {
    const schema = depositFormSchema({ isNew: true, today: '2026-12-01' });
    const r = messages(schema.safeParse({ customer: null, amount: '0', method: '', receivedAt: '2026-12-02', note: '' }));
    expect(r).toEqual({
      customer: 'Choose a customer',
      amount: 'Amount must be at least 0.01',
      method: 'Choose how the deposit was received',
      receivedAt: 'The received date cannot be in the future',
    });
    const edit = depositFormSchema({ isNew: false, today: '2026-12-01' });
    expect(edit.safeParse({ customer: null, amount: '500', method: 'cash', receivedAt: '2026-11-30', note: '' }).success).toBe(true);
  });

  it('requires a password only for new PPP-type VPN accounts', () => {
    const base = { vpnType: 'l2tp' as const, username: 'u1', password: '', routerId: '', customer: null, assignedIp: '', profile: '', notes: '' };
    expect(messages(vpnFormSchema({ isEdit: false }).safeParse(base)).password).toBe('Password is required');
    expect(vpnFormSchema({ isEdit: true }).safeParse(base).success).toBe(true);
    expect(vpnFormSchema({ isEdit: false }).safeParse({ ...base, vpnType: 'wireguard' }).success).toBe(true);
    expect(isPppType('sstp')).toBe(true);
    expect(isPppType('ipsec')).toBe(false);
  });

  it('needs a start for maintenance windows and an end after the start', () => {
    const base = { kind: 'maintenance' as const, title: 'Fibre cut', description: '', severity: 'major' as const, status: 'scheduled', routerIds: [], areaIds: [], startsAt: '', endsAt: '' };
    expect(messages(nocFormSchema.safeParse(base)).startsAt).toBe('Start time is required');
    expect(messages(nocFormSchema.safeParse({ ...base, startsAt: '2026-12-01T10:00', endsAt: '2026-12-01T09:00' })).endsAt).toBe(
      'End time cannot be before the start time',
    );
    expect(nocFormSchema.safeParse({ ...base, kind: 'incident', status: 'investigating' }).success).toBe(true);
  });

  it('needs a serial on ACS devices', () => {
    const r = messages(acsDeviceSchema.safeParse({ serial: '  ', manufacturer: '', model: '', firmware: '', macAddress: '', customer: null, notes: '' }));
    expect(r.serial).toBe('Serial number is required');
  });
});
