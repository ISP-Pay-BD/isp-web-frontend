import { expiryInfo, paymentState, trialDaysLeft } from '@/features/platform/admins/lib/subscription-state';
import { describe, expect, it } from 'vitest';
import {
  adminCreateSchema,
  adminEditSchema,
  adminSubscriptionSchema,
  toDateTimeLocal,
  toPhpDateTime,
  toSubscriptionPayload,
} from '@/features/platform/admins/schemas/admin.schema';
import { mapAdminDetails } from '@/features/platform/admins/api/admins.api';
import { mapDatabaseStatus, mapSystemLogs } from '@/features/platform/settings/api/system.api';

describe('platform admin schemas', () => {
  it('requires portal, name, valid email and an 8+ char password on create', () => {
    const r = adminCreateSchema.safeParse({ tenantId: '', name: 'A', email: 'nope', username: '', password: 'short' });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['tenantId', 'name', 'email', 'password']));
    expect(
      adminCreateSchema.safeParse({ tenantId: '3', name: 'Alpha Admin', email: 'a@b.co', username: '', password: 'longenough' }).success,
    ).toBe(true);
  });

  it('lets edit keep the password blank but rejects a short new one', () => {
    const base = {
      name: 'Alpha Admin',
      email: 'a@b.co',
      username: '',
      mobile: '01700000000',
      address: 'Dhaka',
      areaId: '',
      autoDisconnect: false,
    };
    const parse = (password: string, confirmPassword = password) =>
      adminEditSchema.safeParse({ ...base, password, confirmPassword }).success;
    expect(parse('')).toBe(true);
    expect(parse('abc')).toBe(false);
    expect(parse('long-enough')).toBe(true);
    expect(parse('long-enough', 'different-1')).toBe(false);
  });

  it('rejects an expiry before the renewal date', () => {
    const r = adminSubscriptionSchema.safeParse({
      packageId: '2',
      lastRenewed: '2026-12-01T10:00',
      willExpire: '2026-11-01T10:00',
      subscriptionMode: 'fixed',
      trialEndsAt: '',
      amount: '',
      paidVia: 'Manual',
    });
    expect(r.success).toBe(false);
    expect(r.success ? null : r.error.issues[0].path).toEqual(['willExpire']);
  });
});

describe('subscription payload', () => {
  it('converts datetime-local values to PHP datetimes and adds trial_ends_at only for trials', () => {
    expect(toPhpDateTime('2026-12-01T09:30')).toBe('2026-12-01 09:30:00');
    expect(toDateTimeLocal('2026-12-01 09:30:00')).toBe('2026-12-01T09:30');
    expect(toDateTimeLocal('2026-12-01')).toBe('2026-12-01T00:00');
    expect(toDateTimeLocal(null)).toBe('');
    const fixed = toSubscriptionPayload(fixedValues());
    expect(fixed).toEqual({
      package_id: '2',
      last_renewed: '2026-12-01 00:00:00',
      will_expire: '2027-01-01 23:59:00',
      subscription_mode: 'fixed',
      paid_via: 'Manual',
    });
    expect(toSubscriptionPayload({ ...fixedValues(), amount: '750', paidVia: 'bKash' })).toMatchObject({ amount: '750', paid_via: 'bKash' });
    const trial = toSubscriptionPayload({ ...fixedValues(), subscriptionMode: 'trial', amount: '750' });
    expect(trial.trial_ends_at).toBe('2027-01-01 23:59:00');
    expect(trial).not.toHaveProperty('amount');
    expect(trial).not.toHaveProperty('paid_via');
  });
});

function fixedValues() {
  return { packageId: '2', lastRenewed: '2026-12-01T00:00', willExpire: '2027-01-01T23:59', subscriptionMode: 'fixed' as const, trialEndsAt: '', amount: '', paidVia: 'Manual' };
}

describe('mapAdminDetails (contract N3)', () => {
  it('maps the admin, counts and history lists', () => {
    const d = mapAdminDetails({
      admin: { id: 7, name: 'Alpha', email: 'a@x.io', mobile: '017', status: 'active', tenant_id: 3, tenant_slug: 'alpha', package_name: 'Pro' },
      customer_stats: { total: 10, active: 6, inactive: 4, routers: 2 },
      payments: [{ id: 1, amount: 500, status: 'successful', paid_via: 'bkash', created_at: '2026-11-01' }],
      funding: [],
      audit_logs: [{ id: 9, action: 'admin_subscription_update', meta: { package_id: 2 }, created_at: '2026-11-02' }],
    });
    expect(d.admin).toMatchObject({ id: '7', status: 'active', tenantId: '3', tenantSlug: 'alpha', packageName: 'Pro', willExpire: null });
    expect(d.customerStats).toEqual({ total: 10, active: 6, inactive: 4, routers: 2 });
    expect(d.payments[0]).toMatchObject({ amount: 500, method: 'bkash' });
    expect(d.auditLogs[0].meta).toBe('{"package_id":2}');
  });

  it('survives an empty payload', () => {
    const d = mapAdminDetails(null);
    expect(d.admin.status).toBe('inactive');
    expect(d.payments).toEqual([]);
  });
});

describe('system logs / database mappers', () => {
  it('maps the log viewer payload and merges system + cron files', () => {
    const logs = mapSystemLogs({
      file_name: 'app.log',
      file_size: '1 KB',
      total_lines: 3,
      matched_lines: 1,
      lines: [{ timestamp: '2026-12-01 10:00:00', level: 'error', message: 'boom' }],
      available_files: { system: [{ name: 'app.log', size: '1 KB', mtime: 'now' }], cron: [{ name: 'cron.log', size: '2 KB' }] },
    });
    expect(logs.lines[0]).toEqual({ timestamp: '2026-12-01 10:00:00', level: 'ERROR', message: 'boom' });
    expect(logs.files.map((f) => f.name)).toEqual(['app.log', 'cron.log']);
  });

  it('maps the database status payload', () => {
    const db = mapDatabaseStatus({
      database: 'isp',
      mysql_version: '8.0',
      host: 'localhost',
      stats: { total_tables: 2, total_rows_label: '1,000', total_db_size: '5 MB' },
      tables: [{ name: 'users', engine: 'InnoDB', rows_label: '900', total_size: '4 MB' }],
      backups: [{ name: 'b.sql.gz', size: '1 MB', created_at: '2026-12-01' }],
    });
    expect(db).toMatchObject({ database: 'isp', totalTables: 2, totalRowsLabel: '1,000', totalSize: '5 MB' });
    expect(db.tables[0].rowsLabel).toBe('900');
    expect(db.backups[0].name).toBe('b.sql.gz');
  });
});

describe('Second Admins subscription columns', () => {
  const now = new Date('2026-06-15T12:00:00').getTime();
  const row = (subscriptionStatus: string | null, willExpire: string | null, trialEndsAt: string | null) => ({
    subscriptionStatus,
    willExpire,
    trialEndsAt,
  });

  it('labels the payment state the way the PHP list does', () => {
    expect(paymentState(row('active', '2026-07-15 12:00:00', null), now)).toBe('paid');
    expect(paymentState(row('trialing', '2026-07-15 12:00:00', '2026-06-20 12:00:00'), now)).toBe('trial');
    expect(paymentState(row('suspended', null, '2026-06-01 12:00:00'), now)).toBe('trial_expired');
    expect(paymentState(row('active', '2026-06-01 12:00:00', null), now)).toBe('expired');
    expect(paymentState(row(null, null, null), now)).toBe('none');
  });

  it('counts the days left or since expiry', () => {
    expect(expiryInfo(row('active', '2026-06-18 12:00:00', null), now)).toMatchObject({ expired: false, days: 3 });
    expect(expiryInfo(row('active', '2026-06-13 12:00:00', null), now)).toMatchObject({ expired: true, days: 2 });
    expect(trialDaysLeft(row('trialing', null, '2026-06-29 12:00:00'), now)).toBe(14);
  });
});
