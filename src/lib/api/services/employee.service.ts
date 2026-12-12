import { ApiError, http } from '../client';
import { getResellerId } from '../auth-utils';

/**
 * HR (admin/reseller staff) + employee self-service API.
 *
 * Staff routes resolve the tenant from the JWT (`/v1/employees`, `/v1/employee-payments`,
 * `/v1/employee-accounts`, `/v1/hr/*`, `/v1/installations`). Employee routes live under
 * `/v1/employee-portal/*` and are scoped to the signed-in employee by the backend.
 * Payloads are returned raw (snake_case); each feature maps them in one place.
 */
export type RawRow = Record<string, unknown>;
type Params = Record<string, unknown>;

export interface Coordinates {
  latitude: number;
  longitude: number;
  address?: string;
}

export const hrService = {
  /* ---- meta / summaries ---- */
  meta: (signal?: AbortSignal) => http.get<RawRow>('/v1/hr/meta', undefined, signal),
  employeeSummary: (signal?: AbortSignal) => http.get<RawRow>('/v1/hr/employees/summary', undefined, signal),
  attendanceSummary: (params?: Params, signal?: AbortSignal) => http.get<RawRow>('/v1/hr/attendance/summary', params, signal),
  advanceSummary: (signal?: AbortSignal) => http.get<RawRow>('/v1/hr/advances/summary', undefined, signal),
  paymentSummary: (params?: Params, signal?: AbortSignal) => http.get<RawRow>('/v1/employee-payments/summary', params, signal),

  /* ---- employees ---- */
  listEmployees: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employees', params, { signal }),
  getEmployeeActivity: (id: string, date?: string, signal?: AbortSignal) =>
    http.get<RawRow>(`/v1/employees/${id}/activity`, date ? { date } : undefined, signal),
  createEmployee: (body: RawRow) => http.post<RawRow>('/v1/employees', body),
  updateEmployee: (id: string, body: RawRow) => http.put<RawRow>(`/v1/employees/${id}`, body),
  deleteEmployee: (id: string) => http.delete<RawRow>(`/v1/employees/${id}`),
  /** Admin "Login as" — short-lived, audit-logged employee session (PHP `Employee::employee_login`). */
  impersonateEmployee: (id: string) => http.post<RawRow>(`/v1/employees/${id}/impersonate`, {}),

  /* ---- attendance ---- */
  listAttendance: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employees/attendance', params, { signal }),
  updateAttendance: (id: string, body: RawRow) => http.put<RawRow>(`/v1/employees/attendance/${id}`, body),
  /** CSV of the filtered attendance (PHP `EmployeeAttendance::export`). */
  exportAttendance: (params: Params) => http.download('/v1/attendance/export', params),

  /* ---- advance salary ---- */
  listAdvances: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employees/advance-salary', params, { signal }),
  grantAdvance: (body: RawRow) => http.post<RawRow>('/v1/employees/advance-salary', { ...body, grant: 1 }),
  decideAdvance: (id: string, body: RawRow) => http.put<RawRow>(`/v1/employees/advance-salary/${id}`, body),
  deductAdvance: (id: string) => http.post<RawRow>(`/v1/employees/advance-salary/${id}/deduct`),

  /* ---- salary payments / accounts ---- */
  listPayments: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-payments', params, { signal }),
  salaryBreakdown: (employeeId: string, month: string, year: number, signal?: AbortSignal) =>
    http.get<RawRow>(`/v1/employee-payments/salary-summary/${employeeId}/${encodeURIComponent(month)}`, { year }, signal),
  createPayment: (body: RawRow) => http.post<RawRow>('/v1/employee-payments', body),
  /** PUT /v1/reseller/employee-payments/{rid}/{id} — amount in taka (PHP `EmployeePayment::update`). */
  updatePayment: (id: string, body: RawRow) =>
    http.put<RawRow>(`/v1/reseller/employee-payments/${getResellerId()}/${id}`, body),
  /** DELETE /v1/reseller/employee-payments/{rid} body `{ids}` (PHP `EmployeePayment::delete`). */
  deletePayments: (ids: string[]) =>
    http.delete<RawRow>(`/v1/reseller/employee-payments/${getResellerId()}`, undefined, { ids: ids.map(Number) }),
  listAccounts: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-accounts', params, { signal }),

  /* ---- installation work orders ---- */
  listInstallations: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/installations', params, { signal }),
  createInstallation: (body: RawRow) => http.post<RawRow>('/v1/installations', body),
  updateInstallation: (id: string, body: RawRow) => http.put<RawRow>(`/v1/installations/${id}`, body),
  searchInstallationCustomers: (search: string, signal?: AbortSignal) =>
    http.get<RawRow[]>('/v1/installations/customers', search ? { search } : undefined, signal),
};

export const employeeService = {
  summary: (signal?: AbortSignal) => http.get<RawRow>('/v1/employee-portal/summary', undefined, signal),
  profile: (signal?: AbortSignal) => http.get<RawRow>('/v1/employee-portal/profile', undefined, signal),
  /** Self profile write (name / email / mobile / address) — target is the JWT subject. */
  updateProfile: (body: RawRow) => http.patch<RawRow>('/v1/users/me', body),

  /** My salary payments. Falls back to the `/my-salaries` alias only when the route is
   *  missing (404); auth / server errors surface instead of showing an empty list (L4-15). */
  salaries: async (params: Params, signal?: AbortSignal) => {
    try {
      return await http.getPage<RawRow>('/v1/employee-portal/salaries', params, { signal });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return http.getPage<RawRow>('/v1/employee-portal/my-salaries', params, { signal });
      }
      throw err;
    }
  },
  advances: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-portal/advances', params, { signal }),
  requestAdvance: (body: { amount: number; reason: string }) =>
    http.post<RawRow>('/v1/employee-portal/advances', {
      amount_cents: Math.round(Number(body.amount) * 100),
      reason: body.reason,
    }),

  attendance: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-portal/attendance', params, { signal }),
  checkIn: (coords?: Coordinates) => http.post<RawRow>('/v1/employee-portal/attendance/check-in', coords ?? {}),
  checkOut: (coords?: Coordinates) => http.post<RawRow>('/v1/employee-portal/attendance/check-out', coords ?? {}),
  recordLocation: (coords: Coordinates & { address?: string }) =>
    http.post<RawRow>('/v1/employee-portal/location', coords),

  /** Support tickets assigned to the signed-in employee (`data: { items, stats }`). */
  jobs: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-portal/jobs', params, { listKey: 'items', signal }),
  updateJobStatus: (id: string, status: string) =>
    http.post<RawRow>(`/v1/employee-portal/jobs/${id}/status`, { status }),

  installations: (params: Params, signal?: AbortSignal) => http.getPage<RawRow>('/v1/employee-portal/installations', params, { signal }),
  startInstallation: (id: string, coords?: Coordinates) =>
    http.post<RawRow>(`/v1/employee-portal/installations/${id}/start`, coords ?? {}),
  completeInstallation: (id: string, body: Coordinates & { notes?: string }) =>
    http.post<RawRow>(`/v1/employee-portal/installations/${id}/complete`, body),
};
