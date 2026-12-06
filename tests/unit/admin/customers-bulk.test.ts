import { describe, expect, it } from 'vitest';
import { toTransferBody } from '@/features/admin/customers/api/customers.api';
import {
  TRANSFER_TO_ADMIN,
  transferCustomersSchema,
  transferPopId,
  voiceSmsSchema,
} from '@/features/admin/customers/schemas/bulk.schema';

describe('customer bulk transfer (PHP customer.transfer)', () => {
  it('maps the admin target to pop_id null', () => {
    expect(transferPopId(TRANSFER_TO_ADMIN)).toBeNull();
    expect(transferPopId('12')).toBe('12');
  });

  it('builds the /v1/customers/transfer body with numeric ids', () => {
    expect(toTransferBody({ ids: ['3', '7', 'x'], popId: '12', packageId: '5' })).toEqual({
      customer_ids: [3, 7],
      pop_id: 12,
      package_id: 5,
    });
    expect(toTransferBody({ ids: ['3'], popId: null, packageId: '9' })).toEqual({
      customer_ids: [3],
      pop_id: null,
      package_id: 9,
    });
  });

  it('requires a target and a package', () => {
    const r = transferCustomersSchema.safeParse({ target: '', packageId: '' });
    expect(r.success).toBe(false);
    const messages = r.success ? [] : r.error.issues.map((i) => i.message);
    expect(messages).toEqual(['Select a transfer target', 'Select a package']);
    expect(transferCustomersSchema.safeParse({ target: TRANSFER_TO_ADMIN, packageId: '2' }).success).toBe(true);
  });
});

describe('customer bulk voice SMS', () => {
  it('requires a voice template', () => {
    expect(voiceSmsSchema.safeParse({ templateId: '' }).success).toBe(false);
    expect(voiceSmsSchema.safeParse({ templateId: '4' }).success).toBe(true);
  });
});
