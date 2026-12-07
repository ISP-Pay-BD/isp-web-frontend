'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { hrService, type RawRow } from '@/lib/api/services/employee.service';
import { num, str } from '@/lib/api/case';
import { formatDhakaDate } from '@/lib/format/date';
import { hrKeys } from '../../shared/keys';
import { toSalaryUpdateBody, type SalaryPaymentEditValues } from '../schemas';
import type { PaymentStatus, SalaryBreakdown, SalaryPaymentFormData, SalaryPaymentItem, SalaryPaymentSummary } from '../types';

const STATUSES: PaymentStatus[] = ['successful', 'pending', 'failed'];

/** `year` from the row, else the year of paid_at / created_at, else this year. */
export function payYear(r: RawRow): number {
  const direct = num(r.year);
  if (direct >= 2000) return direct;
  const fromDate = Number(/^(\d{4})/.exec(str(r.paid_at) || str(r.created_at))?.[1]);
  return fromDate >= 2000 ? fromDate : new Date().getFullYear();
}

export function mapSalaryPayment(r: RawRow): SalaryPaymentItem {
  const status = str(r.status) as PaymentStatus;
  return {
    id: str(r.id),
    invoice: str(r.invoice),
    employeeId: str(r.user_id),
    employeeName: str(r.employee_name) === '--' ? '' : str(r.employee_name),
    employeeDesignation: str(r.employee_designation),
    amount: num(r.amount),
    advanceDeducted: num(r.advance_deducted),
    month: str(r.month),
    status: STATUSES.includes(status) ? status : 'pending',
    paidVia: str(r.paid_via),
    methodTrx: str(r.method_trx),
    year: payYear(r),
    paidAt: str(r.paid_at),
    createdAt: str(r.created_at),
  };
}

export interface SalaryFilters {
  page: number;
  perPage: number;
  search: string;
  month: string;
  status: string;
}

export function useSalaries(filters: SalaryFilters) {
  return useQuery({
    queryKey: [...hrKeys.salaries, 'list', filters],
    queryFn: async ({ signal }) => {
      const res = await hrService.listPayments({
        page: filters.page,
        per_page: filters.perPage,
        search: filters.search || undefined,
        month: filters.month !== 'all' ? filters.month : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
      }, signal);
      return { items: res.items.map(mapSalaryPayment), meta: res.meta };
    },
    placeholderData: keepPreviousData,
  });
}

/** Totals per status for the same search/month (status-independent). */
export function useSalarySummary(filters: Pick<SalaryFilters, 'search' | 'month'>) {
  return useQuery({
    queryKey: [...hrKeys.salaries, 'summary', filters],
    queryFn: async ({ signal }): Promise<SalaryPaymentSummary> => {
      const r = await hrService.paymentSummary({
        search: filters.search || undefined,
        month: filters.month !== 'all' ? filters.month : undefined,
      }, signal);
      return {
        totalCount: num(r.total_count),
        successfulCount: num(r.successful_count),
        successfulTotal: num(r.successful_total),
        pendingCount: num(r.pending_count),
        pendingTotal: num(r.pending_total),
        failedCount: num(r.failed_count),
      };
    },
    placeholderData: keepPreviousData,
  });
}

/** Salary / outstanding advance / paid / remaining for one employee-month (prefills the form). */
export function useSalaryBreakdown(employeeId: string, month: string, year: number) {
  return useQuery({
    queryKey: [...hrKeys.salaries, 'breakdown', employeeId, month, year],
    queryFn: async ({ signal }): Promise<SalaryBreakdown> => {
      const r = await hrService.salaryBreakdown(employeeId, month, year, signal);
      return { salary: num(r.salary), advance: num(r.advance), netPaid: num(r.net_paid), remaining: num(r.remaining) };
    },
    enabled: !!employeeId && !!month && year >= 2000,
  });
}

function takaToCents(value: string | number): number {
  const s = String(value).trim();
  const match = /^(\d+)(?:\.(\d*))?$/.exec(s);
  if (!match) return Math.round(Number(s) * 100);
  const whole = Number(match[1]);
  const frac = (match[2] ?? '').padEnd(3, '0');
  const cents = Number(frac.slice(0, 2));
  const roundUp = Number(frac[2]) >= 5 ? 1 : 0;
  return whole * 100 + cents + roundUp;
}

export function useRecordSalaryPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: SalaryPaymentFormData & { idempotencyKey?: string }) =>
      hrService.createPayment({
        employee_id: Number(v.employeeId),
        amount_cents: takaToCents(v.amount),
        paid_at: formatDhakaDate(),
        month: v.month,
        year: v.year,
        status: v.status,
        paid_via: v.paidVia || undefined,
        method_trx: v.methodTrx.trim() || undefined,
        deduct_advances: v.deductAdvances ? 1 : 0,
        idempotency_key: v.idempotencyKey,
      }),
    meta: { silent: true },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: hrKeys.salaries });
      qc.invalidateQueries({ queryKey: hrKeys.accounts });
      qc.invalidateQueries({ queryKey: hrKeys.advances });
    },
  });
}

function useInvalidatePayroll() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: hrKeys.salaries });
    qc.invalidateQueries({ queryKey: hrKeys.accounts });
    qc.invalidateQueries({ queryKey: hrKeys.advances });
  };
}

/** PUT /v1/reseller/employee-payments/{rid}/{id} — field errors come back as 422 details. */
export function useUpdateSalaryPayment() {
  const invalidate = useInvalidatePayroll();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: SalaryPaymentEditValues }) => hrService.updatePayment(id, toSalaryUpdateBody(values)),
    meta: { silent: true },
    onSuccess: invalidate,
  });
}

/** DELETE /v1/reseller/employee-payments/{rid} `{ids}` — single or bulk. */
export function useDeleteSalaryPayments() {
  const invalidate = useInvalidatePayroll();
  return useMutation({
    mutationFn: (ids: string[]) => hrService.deletePayments(ids),
    onSuccess: invalidate,
  });
}
