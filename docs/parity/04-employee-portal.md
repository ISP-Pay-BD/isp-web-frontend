# Employee (`employee`) portal: parity with the old PHP app

The implementation spec for bringing the employee (`/employee`) portal up to the old app, page by page.

**Rule:** every section, card, column, filter, field, button, modal and action in `isp-core` must exist here and behave the same. Extra features are fine.

**Source:** `isp-core` commit `7044331`. Everything below comes from reading both codebases (`isp-core`, `isp-web-frontend`, `isppaybd_rust`). Nothing was clicked through in a browser or run against a database, so "present" means "the code is there", not "tested".

| Mark | Meaning |
|---|---|
| ✅ | present |
| ⚠️ | partly missing |
| ❌ | mostly missing |
| 🔴 | broken now |
| **UI** | the API already exists; frontend work only |
| **API** | needs backend work too |

Paths: old views are under `isp-core/app/Views/`, controllers under `isp-core/app/Controllers/`, new screens under `isp-web-frontend/src/features/employee/`, API under `isppaybd_rust/src/modules/employee_portal/`. All API paths are relative to `/api/v1`.

---

## 1. How to implement one page

1. Open the old view (`Views/dashboard/employee.php`, `Views/employee/*`) **and** `EmployeePortalController.php` / `EmployeePayment.php`.
2. Check the API **method, path, query params, and exact JSON response field names** — `employee_portal` currently has several response-shape mismatches between Rust and `mappers.ts`.
3. Note: `employeeNavigation` lives in `src/config/navigation/index.ts` (lines 26–102); layout (`src/app/(portal)/employee/layout.tsx`) syncs permissions from `GET /v1/auth/me`.
4. Frontend conventions: TanStack Query, react-hook-form + Zod, shared `DataTable`, `<Badge tone>`, `t('key', 'English')` with Bangla translations in `src/i18n/messages/bn/`.

**Done when**
- every item in the section is ticked or listed under "Owner decisions";
- each action was clicked in a browser as an `employee` user against MySQL;
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and `cargo test` pass.

---

## 2. Fix first: broken now 🔴

1. **`GET /v1/employee-portal/summary` response shape mismatch.**
   - Rust `portal_summary` (`employee_portal/api/mod.rs:95-106`) returns `{ employee, recent_payments, pending_advances }`, while frontend `mapSummary` (`mappers.ts:71-91`) expects `{ employee_name, checked_in_today, checked_out_today, today_attendance: { check_in, check_out }, last_location, salary_received, salary_pending, advance_salary_pending_count, advance_salary_approved_total }`.
   - Breaks `/employee/salaries`, `/employee/advance-salary`, and `/employee/attendance` (always shows `৳0` and *"You have not clocked in today"*).
2. **`GET /v1/employee-portal/salaries` field & unit mismatch.**
   - `swagger.rs:1916-1922` routes `/employee-portal/salaries` to `employee_payment::api::list_payments`, which returns `{ id, amount_cents, note, paid_at, created_at }` without `amount`, `net_amount`, `gross_salary`, `advance_deducted`, `month`, `year`, `invoice`, `status`, or `paid_via`. `mapSalary` reads `amount` instead of `amount_cents`, so all salaries show `৳0` and `pending`.
3. **`GET /v1/employee-portal/advances` field & unit mismatch + ignored filters.**
   - Rust `list_portal_advances` returns `{ amount_cents, requested_at, decided_at }` and ignores `page`, `per_page`, and `status` query params. Frontend `mapAdvance` expects `{ amount, created_at, approved_at, deduct_month, rejection_reason }`, so all advance amounts show `0`.
4. **`GET /v1/employee-portal/installations?status=open` returns 0 rows by default.**
   - `EmployeeInstallationsPage.tsx` defaults filter to `'open'`, while Rust `portal_installations` (`web.rs:555-558`) filters literally `status = 'open'` instead of `status IN ('pending', 'assigned', 'in_progress')`.
5. **`POST /v1/employee-portal/attendance/check-in` & `check-out` drop GPS coordinates.**
   - Frontend sends `{ latitude, longitude }`, but `portal_check_in` / `portal_check_out` (`mod.rs:362-417`) do not extract a JSON body and pass `None, None`.

---

## 3. Order of work

| Phase | What | Pages |
|---|---|---|
| P0 | Broken API contracts | Section 2 (5 items) |
| P1 | Missing `isp-core` dashboard & nav items | Auto-location countdown widget (`POST /v1/employee-portal/location`), Change Password route/link in `employeeNavigation` |
| P2 | Attendance & Profile polish | Same-day re-check-in parity (`AttendanceRepository::check_in`), real `nid_number` in `web.rs:131`, dashboard salary/attendance summary cards |

---

## 4. Page map

| Old page (`isp-core`) | New route (`isp-web-frontend`) | Status |
|---|---|---|
| Dashboard (`dashboard/employee.php`) | `/employee/dashboard` | ⚠️ (missing GPS auto-ping widget) |
| My Salaries (`payments/employee/all.php`) | `/employee/salaries` | 🔴 (shows `৳0`) |
| Advance Salary (`employee/advance_salary_list.php`) | `/employee/advance-salary` | 🔴 (shows `0`) |
| Attendance *(widget on dashboard)* | `/employee/attendance` | 🔴 (summary + GPS coords broken) |
| Work Orders *(new in v2)* | `/employee/jobs` | ✅ |
| Installations *(new in v2)* | `/employee/installations` | 🔴 (`status=open` returns 0 rows) |
| Collect Payment *(permission-gated)* | `/employee/collect-payment` | ✅ |
| Add Customer *(permission-gated)* | `/employee/customers/new` | ✅ |
| Support Tickets *(permission-gated)* | `/employee/tickets`, `/[id]` | ✅ |
| My Profile (`profile/profile.php`) | `/employee/profile` | ✅ (`nid_number` empty in Rust) |
| Change Password (`settings/change-password.php`) | none in `/employee` | ❌ (missing nav link) |
| Theme Studio, Give Review | client/shared | ⚠️ (not in `employeeNavigation`) |

---

## 5. Pages

### 5.1 Dashboard

Old: `dashboard/employee.php`, `Dashboard::employee`. New: `EmployeeOperationsPage.tsx`.

- [x] Area paid/due counts & amounts, due customers list, today/month collections, assigned tickets, permission flags
- [ ] **Auto-Location Countdown Widget (`#loc-widget`)**: Live countdown when `location_required` is enabled, auto-pinging `POST /v1/employee-portal/location` at `location_interval` (**UI**; Rust endpoint already exists)
- [ ] Summary cards for Salary Received, Salary Pending, Advance Pending, Days Present, Active/Expired Customers in Area (**UI** + **API**)

### 5.2 My Salaries & Advance Salary

Old: `EmployeePayment::index`, `EmployeePortalController::listAdvanceSalary` / `applyAdvanceSalary`. New: `EmployeeSalariesPage.tsx`, `EmployeeAdvanceSalaryPage.tsx`.

- [ ] Fix `GET /v1/employee-portal/summary`, `/salaries`, and `/advances` DTOs/mappers so amounts, months, statuses, and pagination work (**API** + **UI**)
- [x] Advance salary request (`POST /v1/employee-portal/advances` with `amount_cents`)

### 5.3 Attendance

New dedicated page: `EmployeeAttendancePage.tsx`.

- [ ] Fix `portal_summary` so "Today" card shows clocked-in / clocked-out state (**API**)
- [ ] Extract `{ latitude, longitude, address }` in `portal_check_in` / `portal_check_out` and log to `employee_locations` (**API**)
- [ ] Verify same-day re-check-in after checkout clears `check_out` as in `isp-core` (**API**)

### 5.4 Work Orders & Installations

- [x] Work Orders (`/employee/jobs`) — full parity (`opened` / `processing` / `closed`)
- [ ] Fix `GET /v1/employee-portal/installations?status=open` to match `pending`, `assigned`, `in_progress` (**API** or **UI**)

### 5.5 Profile & Account

- [x] Profile view & update (`GET /v1/employee-portal/profile`, `PATCH /v1/users/me`)
- [ ] Populate `nid_number` in `employee_portal/api/web.rs:131` (**API**)
- [ ] Add `Change Password` link/route (`/employee/change-password` or tab on `/employee/profile`) (**UI**)

---

## 6. Owner decisions

| # | Question | Old app (`isp-core`) | New app now (`isppaybd_v2`) |
|---|---|---|---|
| 1 | Should employee dashboard auto-ping GPS in the background? | yes (`#loc-widget` JS timer) | `POST /v1/employee-portal/location` exists; no UI timer |
| 2 | Should `Theme Studio` & `Give Review` appear in `employeeNavigation`? | yes in `sidebar.php` | omitted from `employeeNavigation` |
