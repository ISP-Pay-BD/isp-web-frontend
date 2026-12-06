import { describe, expect, it } from 'vitest';
import { salaryPaymentEditSchema, toSalaryUpdateBody } from '@/features/admin/hr/salaries/schemas';
import { payYear } from '@/features/admin/hr/salaries/hooks/use-salaries';
import { attendanceExportParams } from '@/features/admin/hr/attendance/hooks/use-attendance';
import { readImpersonation } from '@/features/admin/hr/employees/components/LoginAsEmployeeDialog';

const base = { month: 'March', year: 2026, amount: 15000, status: 'successful' as const, paidVia: 'Cash', methodTrx: ' TX1 ' };

describe('salary payment edit (PHP EmployeePayment::update)', () => {
  it('accepts a valid edit and builds the PUT body in taka', () => {
    const parsed = salaryPaymentEditSchema.parse(base);
    expect(toSalaryUpdateBody(parsed)).toEqual({
      amount: 15000,
      month: 'March',
      year: '2026',
      status: 'successful',
      paid_via: 'Cash',
      method_trx: 'TX1',
    });
  });

  it('needs a payment method only when the payment is successful', () => {
    const r = salaryPaymentEditSchema.safeParse({ ...base, paidVia: '' });
    expect(r.success).toBe(false);
    expect(r.success ? '' : r.error.issues[0].message).toBe('Select payment method');
    expect(salaryPaymentEditSchema.safeParse({ ...base, paidVia: '', status: 'pending' }).success).toBe(true);
  });

  it('rejects zero, too-large amounts and out-of-range years', () => {
    expect(salaryPaymentEditSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(salaryPaymentEditSchema.safeParse({ ...base, amount: 10_000_001 }).success).toBe(false);
    expect(salaryPaymentEditSchema.safeParse({ ...base, year: 1999 }).success).toBe(false);
  });

  it('derives the pay year from the row, then the paid/created date', () => {
    expect(payYear({ year: 2025 })).toBe(2025);
    expect(payYear({ paid_at: '2024-05-01' })).toBe(2024);
    expect(payYear({ created_at: '2023-01-09 10:00:00' })).toBe(2023);
    expect(payYear({})).toBe(new Date().getFullYear());
  });
});

describe('attendance export query', () => {
  it('drops "all" filters and keeps the date window', () => {
    expect(attendanceExportParams({ employeeId: 'all', status: 'all', dateFrom: '2026-11-01', dateTo: '' })).toEqual({
      employee_id: undefined,
      date_from: '2026-11-01',
      date_to: undefined,
      status: undefined,
    });
    expect(attendanceExportParams({ employeeId: '5', status: 'late', dateFrom: '', dateTo: '2026-11-30' })).toMatchObject({
      employee_id: '5',
      status: 'late',
      date_to: '2026-11-30',
    });
  });
});

describe('employee login-as response', () => {
  it('reads the flattened access token and name', () => {
    expect(readImpersonation({ access_token: 'abc', name: 'Rahim' }, 'x')).toEqual({ token: 'abc', name: 'Rahim' });
    expect(readImpersonation({ access_token: 'abc', user_name: 'rahim01' }, 'x')).toEqual({ token: 'abc', name: 'rahim01' });
    expect(readImpersonation(null, 'Fallback')).toEqual({ token: '', name: 'Fallback' });
  });
});
