# Admin portal: parity with the old PHP app

The implementation spec for bringing the tenant admin (`/admin`) portal up to the old app, page by page.

**Rule:** every section, card, column, filter, field, button, modal and action in `isp-core` must exist here and behave the same. Extra features are fine.

**Source:** `isp-core` commit `7044331`. Everything below comes from reading both codebases (`isp-core`, `isp-web-frontend`, `isppaybd_rust`). Nothing was clicked through in a browser or run against a database, so "present" means "the code is there", not "tested". Items marked **verify** were not confirmed.

| Mark | Meaning |
|---|---|
| ✅ | present |
| ⚠️ | partly missing |
| ❌ | mostly missing |
| 🔴 | broken now |
| **UI** | the API already exists; frontend work only |
| **API** | needs backend work too |

Paths: old views are under `isp-core/app/Views/`, controllers under `isp-core/app/Controllers/`, new screens under `isp-web-frontend/src/features/admin/`, API under `isppaybd_rust/src/modules/`. All API paths are relative to `/api/v1`.

---

## 1. How to implement one page

1. Open the old view **and** its controller method. Row action buttons and DataTable columns are often built in the controller, not the view.
2. List every item on the old page against the new one (use the page's section below, then re-check the source).
3. For each write action, copy the controller's validation, permission check and side effects (wallet/ledger entries, MikroTik sync, status changes, SMS notifications, files deleted).
4. Check the API **method, path and every field name** the screen sends. Unknown JSON fields are silently ignored by the backend, so a form can "save" while dropping data.
5. Frontend conventions: thin route in `src/app/(portal)/admin/`, code in `src/features/admin/<module>/`, TanStack Query, react-hook-form + Zod, shared `DataTable`, `<Badge tone>` for status colours, `t('key', 'English')` with a Bangla message for every key in `src/i18n/messages/bn/`.
6. Read `node_modules/next/dist/docs/` before using a Next.js API; this version differs from older ones.

**Done when**
- every item in the section is ticked or listed under "Owner decisions";
- each action was clicked in a browser against a real database and the saved row was checked;
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and `cargo test` pass.

---

## 2. Fix first: broken now 🔴

Found by cross-checking `isp-web-frontend/src/features/admin/` and `src/lib/api/services/` against `isppaybd_rust/src/modules/` and `src/openapi/swagger.rs`.

- [ ] **Customer Excel import (404).** `adminService.importExcel` (`src/lib/api/services/admin.service.ts`) and `customersApi.importExcel` (`src/features/admin/customers/api/customers.api.ts`) post to `/v1/reseller/customers/{id}/import-excel`, which does not exist. `CustomerListHeaderActions.tsx` currently sets `IMPORT_ENABLED = false`. Wire `ImportCustomersPage.tsx` to Rust's existing `POST /v1/customers/import/preview` → `POST /v1/customers/bulk-import`.
- [ ] **Customer bulk router migration (404).** `customersApi.bulkUpdateRouter` posts to `/v1/reseller/customers/{id}/bulk-update-router`; backend only mounts `POST /v1/customers/bulk-update-router`.
- [ ] **Customer ping (404).** `customersApi.ping` posts to `/v1/reseller/customers/{rid}/{id}/ping`; backend only mounts `GET /v1/customers/{id}/ping`.
- [ ] **Customer single delete (405).** `customersApi.remove` sends `DELETE /v1/reseller/customers/{rid}/{id}`; backend only mounts `GET`/`POST`/`PUT` on that path (single delete is `DELETE /v1/customers/{id}`).
- [ ] **Register POP dialog drops/fails payload (400/422).** `RegisterPopDialog.tsx` / `adminService.createPop` sends `{ admin_name, mobile, email, password, ... }` to `POST /v1/pops`, but `CreatePopRequest` (`pop/domain/mod.rs`) requires `name` (no `admin_name` alias) and only reads `parent_pop_id`, `code`, `contact_phone` (or route POP + user creation through `/v1/resellers`).
- [ ] **SMS template save fails / updates nothing (400/422).** `useSaveSmsTemplate` (`features/admin/sms/hooks/use-sms.ts`) sends `{ template_name, message_body }` to `POST/PUT /v1/sms/templates`, but `CreateSmsTemplateRequest` / `UpdateSmsTemplateRequest` (`sms/domain/mod.rs`) expect `{ name, body }`.
- [ ] **Employee advance request fails (400/422).** `employeeService.requestAdvance` (`src/lib/api/services/employee.service.ts`) sends `{ amount, reason }` to `POST /v1/employee-portal/advances`, but `PortalAdvanceRequest` (`employee_portal/domain/mod.rs`) requires `amount_cents`.
- [ ] **Push token unregister sends empty body.** `pushService.unregisterToken` (`src/lib/api/services/push.service.ts`) calls `http.delete('/v1/devices/push-token', { token })`, passing `{ token }` as query params instead of the 3rd `body` argument, so `Json<UnregisterDeviceTokenRequest>` fails.
- [ ] **Push register & campaign fields ignored.** `pushService.registerToken` sends `device_type` instead of `platform`; `pushService.sendCampaign` sends `audience_type`, `tenant_id`, `image_url`, `action_url`, `data` which `CreatePushCampaignRequest` (`push/domain/mod.rs`) ignores.
- [ ] **WhatsApp session creation on platform scope (404).** `useCreateWhatsAppSession` (`features/admin/whatsapp/hooks/use-whatsapp.ts`) calls `POST /v1/platform/whatsapp/sessions` when on `/platform/whatsapp/*`; backend mounts `/whatsapp/sessions` and `/reseller/whatsapp/sessions` only.

---

## 3. Order of work

| Phase | What | Pages |
|---|---|---|
| P0 | Broken actions | Section 2 (10 API mismatches) |
| P1 | **UI** only (backend exists) | Areas bulk delete, Packages `visibility` + bulk delete, Customers (sub-area filter, copy subscription link, bulk auto-match OLT, missing form & subscription tabs), POP Funding/Transaction delete, Interactive MikroTik PPPoE Sync, Employees bulk delete, Support Tickets bulk transfer/delete & unread KPI, Voice SMS gateway selector, SMS bulk delete, Recycle Bin bulk actions |
| P2 | Small **API** + UI | Dashboard (widget customization, `growth_churn` & employee payment charts, uplink pills), POP Edit/Delete/Toggles/Payments, Router Users filters & `customerName` column, Hotspot Users/Reports filters & print, Accounting employee column & COA edit/delete, Employees avatar upload & NID status, Vendor logo upload, BTRC reseller & date filters, Recycle Bin date filters |
| P3 | Larger **API** + UI | Corporate Queue Sync (`/routers/sync-corporate`), Header impersonation return bar + unseen tickets dropdown + reseller balance pill, Voice SMS live balance |

---

## 4. Page map

| Old page (`isp-core`) | New route (`isp-web-frontend`) | Status |
|---|---|---|
| Dashboard (`sAdmin.php`) | `/admin/dashboard` | ⚠️ |
| Service Areas (`areas/all.php`, `new.php`, `edit.php`) | `/admin/areas` | ⚠️ |
| Customers list / expired / inactive / new (`customers/all.php`, etc.) | `/admin/customers`, `/expired`, `/inactive` | 🔴 |
| Customer new / edit (`customers/new.php`, `edit.php`) | `/admin/customers/new`, `/[id]/edit` | ⚠️ |
| Customer details (`customers/details.php`) | `/admin/customers/[id]` | ✅ |
| Customer subscription (`customers/subscription.php`) | `/admin/customers/[id]/subscription` | ⚠️ |
| Customer Excel import (`customers/importExcel.php`) | `/admin/customers/import` | 🔴 |
| Free user requests (`customers/free-requests.php`) | `/admin/customers/free-requests` | ✅ |
| Customer audit (`customers/audit_index.php`) | `/admin/customers/[id]/audit`, `/admin/audit-logs` | ✅ |
| Packages (`packages/all.php`, `new.php`, `edit.php`) | `/admin/packages` | ⚠️ |
| Customer Payments (`payments/customer/all.php`, `new.php`, `edit.php`) | `/admin/customer-payments`, `/new`, `/[id]/edit`, `/[id]/pos` | ⚠️ minor |
| Accounting: Incomes & Expenses (`accounts/incomes.php`, `expenses.php`) | `/admin/accounting/incomes`, `/expenses` | ⚠️ minor |
| Accounting: Reports & OTC (`accounts/report.php`, `otc_report.php`) | `/admin/accounting/reports`, `/admin/reports/otc` | ✅ |
| Accounting: COA, Journal, Balance Sheet | `/admin/accounting/chart-of-accounts`, `/journal-entries`, `/balance-sheet` | ⚠️ minor |
| POP / Resellers (`reseller/index.php`, `add.php`, `edit.php`, `details.php`, `payments.php`) | `/admin/pop/resellers` | 🔴 |
| POP Packages (`reseller/package.php`, `userpackages.php`) | `/admin/pop-packages` | ✅ |
| POP Funding & Transactions (`resellerFunding/index.php`, `transactions.php`) | `/admin/pop/funding`, `/transactions` | ⚠️ |
| Self Recharge, My Wallet, My Payment (`SecondAdmin/subscription.php`, `wallet/`, `payments/default.php`) | `/admin/subscription`, `/wallet`, `/payment` | ✅ minor |
| MikroTik Routers & Sync (`routers/all.php`, `details.php`, `sync.php`, `sync_corporate.php`) | `/admin/routers`, `/[id]`, `/[id]/users` | ⚠️ |
| Router Users (`RouterUsers/allUsers.php`, `activeUsers.php`, `inactiveUsers.php`) | `/admin/routers/[id]/users` | ⚠️ |
| Uplink Monitoring (`routers/uplinks.php`) | `/admin/routers/uplinks` | ✅ |
| IP Pools (`ip_pools/index.php`) | `/admin/ip-pools` | ✅ |
| Hotspot (`hotspot/*`) | `/admin/hotspot`, `/dashboard`, `/packages`, `/users`, `/reports` | ⚠️ |
| OLT Management (`olt/index.php`) | `/admin/olt`, `/vendors`, `/[id]/onus` | ✅ |
| Network Diagram & Map (`network/diagram.php`, `map.php`) | `/admin/network/diagram`, `/map` | ✅ |
| HR: Employees (`employee/all.php`, `new.php`, `edit.php`, `view_details.php`) | `/admin/hr/employees`, `/[id]` | ⚠️ |
| HR: Attendance, Accounts, Advance, Salaries | `/admin/hr/attendance`, `/accounts`, `/advance-salary`, `/salaries` | 🔴 |
| SMS & SMS Templates (`sms/all.php`, `template.php`, `event_config.php`) | `/admin/sms`, `/sms-templates` | 🔴 |
| Voice SMS (`voice_sms/index.php`, `new.php`) | `/admin/voice-sms` | ⚠️ |
| Push Notifications (`push_notifications/index.php`) | `/admin/push` | 🔴 |
| WhatsApp Business (6 pages) | `/admin/whatsapp/{inbox,templates,message-log,opt-ins,campaigns,settings}` | ✅ |
| Remote Support (`remote_support/index.php`) | `/admin/remote-access` | ✅ |
| Support Tickets (`tickets/all.php`, `details.php`, `new.php`, `edit.php`) | `/admin/support`, `/[id]` | ⚠️ |
| Bandwidth Buy & Sell (`bandwidth/*`, `bandwidth_sell/*`) | `/admin/bandwidth/buy/*`, `/sell/*`, `/daily-bill` | ✅ |
| Purchase (`purchase/*`) | `/admin/purchase/{vendors,requisitions,bills}` | ⚠️ minor |
| Inventory (`inventory/*`) | `/admin/inventory/{units,locations,categories,items,stock}` | ✅ |
| Services: Shop, News, Movie Servers | `/admin/shop`, `/news`, `/movie-servers` | ✅ |
| BTRC Report (`reports/btrc.php`) | `/admin/reports/btrc` | ⚠️ |
| Recycle Bin (`recyclebin/index.php`) | `/admin/recycle-bin` | ⚠️ |
| User Access (`access/default-access.php`, `custom-access.php`) | `/admin/user-access` | ✅ |
| Software Settings (`settings/software-settings.php`) | `/admin/settings` | ✅ |
| My Profile & Change Password (`profile/profile.php`, `settings/change-password.php`) | `/admin/profile` | ⚠️ minor |
| Theme Studio & My Review (`theme-studio.php`, `my_review.php`) | `/admin/theme-studio`, `/my-review` | ✅ |
| Header (`layout/header.php`) | `PortalHeader.tsx` | ⚠️ |

New pages with no old equivalent (keep): `/admin/hierarchy`, `/admin/acs`, `/admin/addons`, `/admin/ai-chat`, `/admin/announcements`, `/admin/billing/*`, `/admin/branding`, `/admin/collections/*`, `/admin/compliance/ip-logs`, `/admin/contracts`, `/admin/corporate/queues`, `/admin/dealers`, `/admin/developers`, `/admin/engines/*`, `/admin/fix-wifi-runs`, `/admin/fraud`, `/admin/guest-wifi/*`, `/admin/ipam`, `/admin/jobs`, `/admin/leads`, `/admin/network-control/*`, `/admin/network-watch/*`, `/admin/noc`, `/admin/notifications/usage-alerts`, `/admin/payment-gateways/*`, `/admin/payments/{credits,reconcile}`, `/admin/radius/*`, `/admin/rewards/*`, `/admin/services/*`, `/admin/wireless/*`.

---

## 5. Pages

### 5.1 Dashboard

Old: `dashboard/sAdmin.php`, `Dashboard::index`, `sadminData`, `sadminChartsData`, `bandwidthUsage`. New: `dashboard/pages/AdminDashboardPage.tsx`.

Present: 5 primary KPI cards, 4 metric strips (Customer, Package/Coverage, Staff/Payroll, Network), active routers live status, Collected vs Pending by Month, Last 7 Days, Package Distribution donut, Payment Method Mix, Support Tickets summary, Revenue by Service Area, Recent Payments, Needs Attention, Quick Actions.

- [ ] Widget customization: show/hide, drag-reorder, and "Group Metrics" toggle (**UI**; match `PlatformDashboardPage.tsx` `localStorage` pattern)
- [ ] Growth & Subscriber Health/Churn charts (`growth_churn` is already returned by Rust `dashboard` module) (**UI**)
- [ ] Employees Payment Report chart (`employee_payment_statistics`) and Daily Data Consumption / Bandwidth widget (`total_data_gb`) (**UI** / **API**)
- [ ] Router **Uplink status pills** (`X Uplinks Down` / `All Uplinks Up` from `uplink_info`) (**UI** / **API**)
- [ ] Trial expiry banner when tenant is on trial (verify if global layout already shows it)

### 5.2 Service Areas

Old: `areas/all.php`, `new.php`, `edit.php`, `newsub.php`, `editsub.php`, `Area`. New: `areas/pages/AreasPage.tsx`.

Present: 4 KPI cards, 2-pane master-detail (searchable/filterable Areas on left, Sub-areas/Boxes on right), Create/Edit/Delete modals for Areas and Sub-areas.

- [ ] Bulk checkbox selection and **Delete Selected** on Areas and Sub-areas tables (**UI**; `areas.api.ts` already supports `remove(ids)` and `removeSub(ids)`, and Rust has `POST /areas/bulk-delete` and `POST /areas/sub-areas/bulk-delete`)

### 5.3 Customers (List, Expired, Inactive, New/Edit, Details, Import, Audit)

Old: `customers/all.php`, `allInactive.php`, `allnew.php`, `new.php`, `edit.php`, `details.php`, `importExcel.php`, `audit_index.php`, `Customer`, `Audit`. New: `customers/pages/AllCustomersPage.tsx`, `ExpiredCustomersPage.tsx`, `InactiveCustomersPage.tsx`, `CustomerFormSections.tsx`, `CustomerDetailPage.tsx`, `ImportCustomersPage.tsx`, `CustomerAuditPage.tsx`.

Present: KPI strip, search, status pills, Area/Package/Router/Protocol/Expiry Cycle filters, PPPoE secret + copy, Export Excel, Sync PPPoE, Bulk actions (SMS, Voice SMS, Transfer, Migrate Router, Change Package, Account Status, Recharge, Delete), Details page (Ping, Kick, Toggle, PPPoE reveal, OLT/ONU diagnostic, bandwidth history, RADIUS, fiber specs, map, payment ledger), Free Requests, Audit log.

- [ ] Fix broken API calls in Section 2: `importExcel` (404), `bulkUpdateRouter` (404), `ping` (404), single `remove` (405) (**UI**)
- [ ] Enable Excel Import (`IMPORT_ENABLED = true` in `CustomerListHeaderActions.tsx`) wired to `POST /v1/customers/import/preview` and `POST /v1/customers/bulk-import` (**UI**)
- [ ] **Sub-area filter** in `CustomerFiltersCard.tsx` (**UI**)
- [ ] **Copy Subscription Link** row action in `customer-columns.tsx` (**UI**)
- [ ] **Bulk Auto-Match OLT** toolbar action (`POST /customers/bulk-auto-match-olt` — verify endpoint) (**UI** / **API**)
- [ ] New/Edit form (`CustomerFormSections.tsx`) missing sections from `new.php`/`edit.php`:
  - Avatar upload, Map/Geolocation (`latitude`/`longitude` picker), `daily_bill` toggle (**UI**)
  - Static IP / Corporate fields (`access_type = static`, `static_ip`, `static_subnet`, `target_interface`, `upload_limit`, `download_limit`, `pool_id`) (**UI** / **API**)
  - OLT/ONU selector & auto-detect (`olt_id`, `pon_tech`, `unassigned_onu`), Fiber/Cable specs (`cable_requirement`, `fiber_code`, `number_of_core`, `core_color`, `otc`), Customer Portal credentials & Send Welcome SMS checkbox (**UI**)

### 5.4 Customer Subscription

Old: `customers/subscription.php`, `Customer::subscription`. New: `customer-billing/pages/CustomerSubscriptionPage.tsx`.

Present: Renew/Extend card, Multi-month billing manager, Payment history.

- [ ] Add **Change Package**, **Change Router**, and **Edit Connection Date (`created_at`)** tabs from `customers/subscription.php` (**UI**)

### 5.5 Free User Requests

Old: `customers/free-requests.php`. New: `customers/pages/FreeRequestsPage.tsx`.

Present: ✅ Pending/Approved/Rejected tabs, counts, Approve and Reject actions.

### 5.6 Packages

Old: `packages/all.php`, `new.php`, `edit.php`, `Packages`. New: `packages/pages/PackagesPage.tsx`.

Present: KPI ribbon, Table & Grid view, Search, Status filter, Inspector sheet, Create/Edit dialog, single Delete.

- [ ] Add **`visibility`** (Visible / Hidden to Customer) field in `PackageFormDialog.tsx`, column in table, and filter in `PackagesToolbar.tsx` (**UI**; Rust `modules/package` already supports `visibility`)
- [ ] Add **Bulk Delete** checkboxes + Delete Selected button (**UI** / **API**)

### 5.7 Customer Payments

Old: `payments/customer/all.php`, `new.php`, `edit.php`, `invoice.php`, `pos.php`, `CustomerPayment`. New: `customer-payments/pages/CustomerPaymentsPage.tsx`, `NewCustomerPaymentPage.tsx`, `EditCustomerPaymentPage.tsx`.

Present: KPI ribbon, Status/Method/Date-range filters, Search, CSV Export, Record/Edit Payment, A4 Receipt modal, POS Slip, Manual Invoice modal, Send SMS, Single & Bulk Delete.

- [ ] Separate `Month`, `Package Price`, and `Invoice Date` vs `Payment Date` columns in the main table (**UI**)
- [ ] Inline edit for manual invoices in `ManualInvoiceDialog` (or keep unified `EditCustomerPaymentPage`) (**UI**)
- [ ] Manual **Generate Invoices** button if staff trigger is needed outside cron (`POST /payments/generate-invoices` exists) (**UI**)

### 5.8 Accounting & Reports

Old: `accounts/incomes.php`, `expenses.php`, `report.php`, `otc_report.php`, `chart_of_accounts.php`, `journal_entries.php`, `balance_sheet.php`. New: `accounting/pages/*`, `reports/pages/OtcReportPage.tsx`.

Present: Full Incomes/Expenses CRUD + Approve/Reject + Categories + Export, COA list + Create + View Ledger, Journal Entries + New Voucher, Balance Sheet + Equation check, Accounting Summary Report, OTC Report.

- [ ] **Employee** column/association on Income and Expense ledger tables (**UI** / **API**)
- [ ] **Edit / Delete** actions on custom accounts in `ChartOfAccountsPage.tsx` (**UI** / **API**)

### 5.9 POP / Resellers & POP Packages

Old: `reseller/index.php`, `add.php`, `edit.php`, `details.php`, `package.php`, `userpackages.php`, `payments.php`, `resellerFunding/index.php`, `transactions.php`. New: `pop/pages/PopResellersPage.tsx`, `PopFundingPage.tsx`, `PopTransactionsPage.tsx`, `pop-packages/pages/PopPackagesPage.tsx`.

Present: POP list, Register POP dialog (broken payload — Section 2), Log in as POP, Details modal (negative balance toggle), POP Funding credit/debit + ledger, POP Transactions + voucher + CSV, POP Packages + sync.

- [ ] Fix `RegisterPopDialog.tsx` / `adminService.createPop` payload mismatch (Section 2) (**UI** or **API**)
- [ ] **Edit POP** (`reseller/edit.php`), **Delete / Bulk Delete POP**, **POP Subscription / Extend** (`reseller/subscription.php`), **POP Payments / Payment Details** (`reseller/payments.php`), and **POP OLT view** (`reseller/olt.php`) (**UI** / **API**)
- [ ] Inline table toggles in `PopResellersPage.tsx` for **Reseller Enabled**, **Fund Enabled**, and **Clients Status** (backend already has `/pops/{id}/status`, `/pops/{id}/fund-enabled`, `/pops/{id}/clients-status`) (**UI**)
- [ ] **Delete Funding / Transaction** button on `PopFundingPage.tsx` and `PopTransactionsPage.tsx` (`DELETE /pops/{id}/funding/{funding_id}` and `DELETE /transactions/{id}` exist) (**UI**)

### 5.10 Self Recharge, My Wallet & My Payment

Old: `SecondAdmin/subscription.php`, `wallet/index.php`, `payments/default.php`. New: `subscription/pages/SelfRechargePage.tsx`, `wallet/pages/WalletPage.tsx`, `payment/pages/AdminPaymentPage.tsx`.

- [x] Plan card, quota bar, plan selector, gateway checkout, wallet top-up, add-ons, PAYG switch, ledger, invoices, receipt modal
- [ ] Show itemized **base fee + per-user rate + multi-month/yearly discount** breakdown on `SelfRechargePage.tsx` current plan card (**UI**)

### 5.11 MikroTik Routers, Router Users, Uplinks & IP Pools

Old: `routers/all.php`, `new.php`, `edit.php`, `details.php`, `sync.php`, `sync_corporate.php`, `uplinks.php`, `RouterUsers/*`, `ip_pools/index.php`. New: `routers/pages/RoutersPage.tsx`, `isp-ops/pages/RouterDetailPage.tsx`, `RouterUsersPage.tsx`, `uplinks/pages/UplinksPage.tsx`, `ip-pools/pages/IpPoolsPage.tsx`.

- [ ] **Bulk Disable Selected** checkboxes + toolbar action on `RoutersPage.tsx` and quick-link button to **Uplink Alerts** (**UI** / **API**)
- [ ] **Interactive PPPoE User Sync table** (`routers/sync.php`): secret-selection table with bulk Package, Area, Expire Date, "Username as Name", "Username as Password", "Auto-Fill", and CSV export (**UI**; Rust `router_sync` already has `list_pppoe_secrets` and selective import)
- [ ] **Corporate Queue Sync** (`routers/sync_corporate.php`) (**UI** + **API**)
- [ ] **Router Users (`RouterUsersPage.tsx`)**: add `Customer Name`, `Service`, and `Session ID` columns, plus `Service`, `Profile`, and `Last Logged Out (From / To)` filters (**UI** for `service`/`sessionId`; **API + UI** for `customerName` and date/profile filters)
- [x] Uplinks (`UplinksPage.tsx`) & IP Pools (`IpPoolsPage.tsx`)

### 5.12 Hotspot, OLT, Network Diagram & Map

Old: `hotspot/*`, `olt/index.php`, `network/diagram.php`, `map.php`. New: `hotspot/pages/*`, `olt/pages/OltPage.tsx`, `network/pages/NetworkDiagramPage.tsx`, `NetworkMapPage.tsx`.

- [ ] **Hotspot Users (`HotspotUsersPage.tsx`)**: `Server` dropdown filter, `Comment` search filter, `Print` users, `QR` bulk generator, and compact view toggle (**UI**)
- [ ] **Hotspot Reports (`HotspotReportsPage.tsx`)**: `Day` / `Month` / `Year` granular filters, `Print` button, and **Delete** report rows (**UI** + **API** for delete)
- [x] OLT (`OltPage.tsx`, `OltOnusPage.tsx`, `OltVendorsPage.tsx`) & Network Diagram / Map

### 5.13 HR / Staff

Old: `employee/all.php`, `new.php`, `edit.php`, `view_details.php`, `attendance.php`, `accounts.php`, `advance_salary_list.php`, `payments/employee/all.php`. New: `hr/employees/*`, `hr/attendance/*`, `hr/accounts/*`, `hr/advance-salary/*`, `hr/salaries/*`.

- [ ] Fix `employeeService.requestAdvance` (`amount` → `amount_cents`) in Section 2 (**UI**)
- [ ] **Employees (`EmployeesPage.tsx` / `EmployeeModal.tsx`)**: Bulk **Delete Selected** checkboxes, Employee **Photo/Avatar upload**, and **NID status** column/indicator (**UI**; **API** if avatar upload not wired)
- [ ] **Attendance (`AttendancePage.tsx`)**: verify `Duration` column is displayed (**UI**)
- [ ] **Salaries (`SalariesPage.tsx`)**: `Service Area` column from `payments/employee/all.php` (**UI**)

### 5.14 SMS, SMS Templates, Voice SMS, Push, WhatsApp & Remote Support

Old: `sms/*`, `voice_sms/*`, `push_notifications/*`, `whatsapp/*`, `remote_support/*`. New: `sms/*`, `sms-templates/*`, `voice-sms/*`, `push/*`, `whatsapp/*`, `remote-access/*`.

- [ ] Fix `useSaveSmsTemplate`, `pushService.unregisterToken`, `pushService.registerToken`/`sendCampaign`, and `useCreateWhatsAppSession` in Section 2 (**UI** + **API**)
- [ ] **SMS (`SmsPage.tsx`)**: Bulk **Delete Selected** SMS logs (**UI** / **API**)
- [ ] **Voice SMS (`VoiceSmsPage.tsx`)**: Default Gateway selector + **Update Gateway** form (**UI**), and live **Check Balance** widget (**UI** + **API**)
- [x] SMS Templates & Event Config, Push Notifications UI, WhatsApp (6 pages), Remote Support

### 5.15 Support Tickets

Old: `tickets/all.php`, `details.php`, `new.php`, `edit.php`. New: `support/pages/SupportTicketsPage.tsx`, `SupportTicketDetailPage.tsx`.

- [ ] **Bulk Transfer** (assign to employee) and **Bulk Delete** on `SupportTicketsPage.tsx` (**UI**; Rust `ticket/api/mod.rs` already has `StaffTransferTicketsRequest` and `StaffBulkDeleteTicketsRequest`)
- [ ] **Unread KPI card** and split-pane inbox view (**UI**)

### 5.16 Bandwidth Buy/Sell, Purchase & Inventory

Old: `bandwidth/*`, `bandwidth_sell/*`, `purchase/*`, `inventory/*`. New: `bandwidth/pages/*`, `purchase/pages/*`, `inventory/pages/*`.

- [x] Bandwidth Buy & Sell, Purchase (Vendors, Requisitions, Bills), Inventory (Units, Locations, Categories, Items, Stock, CPE Assign, Transfers)
- [ ] **Vendors / Providers (`VendorsPage.tsx`)**: Company **Logo image upload** from `inventory/provider.php` (**UI** + **API**)

### 5.17 Services: Shop, News & Movie Servers

Old: `shop/manage.php`, `news/manage.php`, `news/movie_manage.php`. New: `shop/pages/ShopManagementPage.tsx`, `news/pages/AdminNewsPage.tsx`, `movie-servers/pages/MovieServersPage.tsx`.

- [x] Shop Products & Orders, News & Notices, Movie Servers

### 5.18 BTRC Report & Recycle Bin

Old: `reports/btrc.php`, `recyclebin/index.php`. New: `reports/pages/BtrcReportPage.tsx`, `recycle-bin/pages/RecycleBinPage.tsx`.

- [ ] **BTRC Report**: Add **Reseller filter** and **From Date / To Date** filters (**API + UI**; extend `BtrcPageQuery`)
- [ ] **Recycle Bin**: Add **From / To date filters** (**API + UI**; extend `RecycleBinListQuery`) and **Bulk Restore Selected / Bulk Delete Forever** checkboxes (**UI**)

### 5.19 Software Settings, User Access, Profile, Theme Studio & My Review

Old: `settings/software-settings.php`, `access/*`, `profile/profile.php`, `settings/change-password.php`, `settings/theme-studio.php`, `reviews/my_review.php`. New: `settings/pages/SettingsPage.tsx`, `user-access/pages/UserAccessPage.tsx`, `profile/pages/ProfilePage.tsx`, `theme-studio/pages/ThemeStudioPage.tsx`, `my-review/pages/MyReviewPage.tsx`.

- [x] Software Settings (all tabs), User Access (role matrix + custom access), Profile + Change Password + Security tabs, Theme Studio, My Review
- [ ] Add standalone `/admin/change-password` route alias if direct URL parity with `isp-core` `/change-password` is desired (**UI**)

### 5.20 Header

Old: `layout/header.php`. New: `components/layout/PortalHeader.tsx`.

Present: Sidebar trigger, Command Palette (`⌘K`), Locale toggle, Theme Studio trigger, Dark mode toggle, Notifications bell + unread count, Shortcuts, User menu.

- [ ] **Impersonation Return Banner** (`Return to Super Admin` / `Return to Admin` when impersonating a tenant or employee; `LoginAsEmployeeDialog` exists, `POST /auth/return` exists, but `PortalHeader` has no return bar) (**UI**)
- [ ] **Unseen Support Tickets dropdown** (`countUnseenTicket()` red badge + quick links) (**UI**)
- [ ] **Reseller Wallet Balance pill** in header when logged in as `resellerAdmin` / `reseller` (**UI**)

---

## 6. Owner decisions

| # | Question | Old app (`isp-core`) | New app now (`isppaybd_v2`) |
|---|---|---|---|
| 1 | Include PPPoE passwords in customer Excel export? | yes | no |
| 2 | Customer Excel import: 1-step direct upload or 2-step preview → commit? | 2-step preview + process | `IMPORT_ENABLED = false` (broken 1-step call; backend has 2-step `import/preview` + `bulk-import`) |
| 3 | Standalone `/admin/change-password` route vs tab inside `/admin/profile`? | separate `/change-password` page | tab inside `/admin/profile` |
| 4 | Should deleting a POP/Reseller cascade-delete its customers or block/reassign? | soft/cascade options in `Reseller.php` | no delete UI on `PopResellersPage` |
| 5 | Should `PortalHeader` show Google Translate widget or keep v2 `bn`/`en` locale toggle? | Google Translate widget | built-in `bn`/`en` i18n toggle |

Until decided, the safer behaviour in the right-hand column stays.
