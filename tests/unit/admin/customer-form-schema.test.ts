import { describe, expect, it } from 'vitest';
import {
  compactPayload,
  customerCreateSchema,
  customerEditSchema,
  toCustomerEditPayload,
  type CustomerEditValues,
} from '@/features/admin/customers/schemas/customer.schema';

const messages = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

const base = {
  name: 'Rahim Uddin',
  mobile: '01700000000',
  email: '',
  address: 'Mirpur 10, Dhaka',
  nid_number: '',
  package_id: '3',
  area_id: '1',
  sub_area_id: '',
  router_id: '2',
  status: 'active' as const,
  connection_type: 'fiber',
  client_type: 'home',
  billing_status: 'active',
};

const create = {
  ...base,
  pppoe_name: 'rahim01',
  pppoe_password: 'secret1',
  pppoe_service: 'pppoe',
  pppoe_profile: '10M',
  will_expire: '',
};

describe('customer create schema', () => {
  it('accepts a complete new customer', () => {
    expect(customerCreateSchema.safeParse(create).success).toBe(true);
  });

  it('requires the identity, location, router and PPPoE fields', () => {
    const r = messages(
      customerCreateSchema.safeParse({
        ...create,
        name: ' ',
        address: '',
        package_id: '',
        area_id: '',
        router_id: '',
        pppoe_name: 'ab',
        pppoe_password: '123',
        pppoe_service: '',
        pppoe_profile: '',
      }),
    );
    expect(r).toEqual({
      name: 'Name must be at least 2 characters',
      address: 'Address is required',
      package_id: 'Package is required',
      area_id: 'Area is required',
      router_id: 'Router is required',
      pppoe_name: 'PPPoE username must be at least 3 characters',
      pppoe_password: 'PPPoE password must be at least 4 characters',
      pppoe_service: 'PPPoE service is required',
      pppoe_profile: 'PPPoE profile is required',
    });
  });

  it('validates mobile, email and NID formats', () => {
    const r = messages(
      customerCreateSchema.safeParse({
        ...create,
        mobile: '01712',
        email: 'nope',
        nid_number: '12AB',
      }),
    );
    expect(r).toEqual({
      mobile: 'Enter a valid mobile number (11–15 digits)',
      email: 'Enter a valid email',
      nid_number: 'Digits only',
    });
    expect(
      customerCreateSchema.safeParse({
        ...create,
        mobile: '+8801700000000',
        email: 'a@b.co',
        nid_number: '1234567890',
      }).success,
    ).toBe(true);
  });

  it('trims text fields', () => {
    const r = customerCreateSchema.parse({ ...create, name: '  Rahim  ', pppoe_name: ' rahim01 ' });
    expect(r.name).toBe('Rahim');
    expect(r.pppoe_name).toBe('rahim01');
  });

  it('drops empty optional values from the create payload', () => {
    const parsed = customerCreateSchema.parse(create);
    const payload = compactPayload({ ...parsed, will_expire: '' });
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('sub_area_id');
    expect(payload).not.toHaveProperty('will_expire');
    expect(payload).toMatchObject({ name: 'Rahim Uddin', package_id: '3', pppoe_name: 'rahim01' });
  });
});

describe('customer edit schema', () => {
  const edit: CustomerEditValues = { ...base, will_expire: '2026-12-31', pppoe_profile: '' };

  it('does not need PPPoE credentials on edit', () => {
    expect(customerEditSchema.safeParse(edit).success).toBe(true);
  });

  it('still requires the base fields', () => {
    const r = messages(customerEditSchema.safeParse({ ...edit, name: '', router_id: '' }));
    expect(Object.keys(r).sort()).toEqual(['name', 'router_id']);
  });

  it('sends only the changed fields', () => {
    expect(
      toCustomerEditPayload({ ...edit, name: 'New Name' }, { name: true, mobile: false }),
    ).toEqual({ name: 'New Name' });
    expect(toCustomerEditPayload(edit, {})).toEqual({});
  });

  it('appends the end-of-day time to a changed expiry and skips a cleared one', () => {
    expect(toCustomerEditPayload(edit, { will_expire: true })).toEqual({
      will_expire: '2026-12-31 23:59:59',
    });
    expect(toCustomerEditPayload({ ...edit, will_expire: '' }, { will_expire: true })).toEqual({});
  });

  it('skips a cleared PPPoE profile but sends other cleared fields as empty strings', () => {
    expect(toCustomerEditPayload({ ...edit, pppoe_profile: '' }, { pppoe_profile: true })).toEqual(
      {},
    );
    expect(
      toCustomerEditPayload({ ...edit, pppoe_profile: '20M' }, { pppoe_profile: true }),
    ).toEqual({ pppoe_profile: '20M' });
    expect(
      toCustomerEditPayload({ ...edit, sub_area_id: undefined }, { sub_area_id: true }),
    ).toEqual({ sub_area_id: '' });
  });
});
