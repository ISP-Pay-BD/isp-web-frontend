# Reseller (`resellerAdmin`) portal: parity with the old PHP app

The implementation spec for bringing the reseller (`resellerAdmin`) experience up to the old app, page by page.

**Rule:** every section, card, column, filter, field, button, modal and action visible to `resellerAdmin` in `isp-core` must exist here and behave the same. Extra features are fine.

**Source:** `isp-core` commit `7044331`. Everything below comes from reading both codebases (`isp-core`, `isp-web-frontend`, `isppaybd_rust`). Nothing was clicked through in a browser or run against a database, so "present" means "the code is there", not "tested".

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

1. Open the old view **and** its controller method (`Dashboard::reseller`, `AllResellersPackage`, `ResellerFunding`, `Reseller`, etc.).
2. Note that in v2, `resellerAdmin` shares `/admin/*` with `admin` (`src/config/navigation/admin.ts` + `src/lib/auth/route-access.ts`), so every shared page must respect `resellerAdmin` permissions and POP-scoped data.
3. Check the API **method, path, permission gate, and every field name** — several `/v1/pops/*` and `/v1/reseller/*` handlers currently enforce `role == "admin"` or expect a JSON body that the frontend omits.
4. Frontend conventions: TanStack Query, react-hook-form + Zod, shared `DataTable`, `<Badge tone>`, `t('key', 'English')` with Bangla translations in `src/i18n/messages/bn/`.

**Done when**
- every item in the section is ticked or listed under "Owner decisions";
- each action was clicked in a browser as a `resellerAdmin` user against MySQL;
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and `cargo test` pass.

---

## 2. Fix first: broken now 🔴

1. **Sidebar & ACL lock-out on POP Funding & POP Transactions.**
   - `admin.ts` nests `/admin/pop/funding` and `/admin/pop/transactions` under `Resellers: read`. Standard `resellerAdmin` users do not have `Resellers` permission (and `GET /v1/pops` returns 403), locking them out of their own funding & transaction ledgers (which were always visible in `isp-core`).
2. **`/admin/payment` returns 403 for `resellerAdmin`.**
   - `EXPIRED_ALLOWED_PREFIXES.resellerAdmin` and `admin.ts` (`my-payment-admin`) expose `/admin/payment`, which calls `GET /v1/reseller/payments/{rid}`, but `lane_i.rs:488` (`tenant_payments`) enforces `require_admin(&user)?` (`admin` only).
3. **`POPs Packages` (`pop_price_list.rs:52-61`) blocks `resellerAdmin` edits.**
   - `managed_pop()` rejects `user.0.role != "admin"`, preventing `resellerAdmin` from editing `selling_price` and `preview` days as allowed in `isp-core` (`AllResellersPackage::updatePackage`).
4. **`admin.ts` vs `RESELLER_BLOCKED_PREFIXES` mismatch.**
   - `Reports` (`/admin/reports/btrc`, `/usage`), `Collections > Cash Book`, and `Settings` (`/admin/settings`) are visible in `admin.ts` for `resellerAdmin` even though `route-access.ts` blocks them. Meanwhile `Theme Studio` is restricted to `['admin']` in `admin.ts` (was available to `resellerAdmin` in `isp-core`).
5. **POP toggle & delete mismatches in `use-pop.ts` vs `swagger.rs` (when managing sub-POPs):**
   - `POST /v1/pops/{id}/status` is wired to `reactivate_reseller` (always reactivates, never suspends).
   - `DELETE /v1/pops/{id}` is wired to `suspend_reseller` (suspends instead of deleting).
   - `useTogglePopFund` (`POST /v1/pops/{id}/fund-enabled`), `useTogglePopClients` (`POST /v1/pops/{id}/clients-status`), and `useTogglePopNegative` (`POST /v1/pops/{id}/toggle-negative`) send **no JSON body**, while Rust requires `ToggleFundRequest`, `ToggleClientsRequest`, and `ToggleNegativeRequest` → 400/422.

---

## 3. Order of work

| Phase | What | Pages |
|---|---|---|
| P0 | Broken ACLs, routes & toggle bodies | Section 2 (5 items) |
| P1 | Navigation & UI alignment | `admin.ts` role/permission cleanup, `PopFundingPage` hide record form for self, `Theme Studio` role |
| P2 | Reseller-specific dashboard & ledgers | `AdminDashboardPage` reseller KPIs (`Remaining Fund`, `Max Minus`, `Billing Mode`, `Employees Payment` chart), `PopTransactionsPage` wired to `/v1/resellers/{id}/transactions`, `POPs Packages` wholesale vs selling price edit |
| P3 | Header & extra parity | Header POP Balance Top-up Notification bell (`countResellerFundNotifications`), `Reseller::payment_details/{id}` |

---

## 4. Page map

| Old page (`isp-core`) | New route (`isp-web-frontend`) | Status |
|---|---|---|
| Reseller Dashboard (`dashboard/reseller.php`) | `/admin/dashboard` | ⚠️ |
| POPs Packages (`reseller/userpackages.php`) | `/admin/pop-packages` / `/admin/packages` | 🔴 |
| POP Funding (`resellerFunding/index.php`) | `/admin/pop/funding` | 🔴 |
| POP Transactions (`resellerFunding/transactions.php`) | `/admin/pop/transactions` | 🔴 |
| Self Recharge (`SecondAdmin/subscription.php`) | `/admin/subscription` | ⚠️ (`expiredOnly: true` in nav) |
| My Payment (`payments/default.php`) | `/admin/payment` | 🔴 (403 in `lane_i.rs`) |
| Service Areas (`areas/all.php`) | `/admin/areas` | ✅ |
| Customers / Expired / Due (`customers/all.php`) | `/admin/customers`, `/expired` | ✅ |
| Customers Payment (`payments/customer/all.php`) | `/admin/customer-payments` | ✅ (verify perm gating) |
| HR, Accounting, Bandwidth, Hotspot, OLT, Network, Comms, Support, Shop/News/Movies, Rewards, Profile, Review | Shared `/admin/*` routes | ✅ (permission-gated) |
| Theme Studio (`settings/theme-studio.php`) | `/admin/theme-studio` | ⚠️ (hidden from `resellerAdmin` in `admin.ts`) |
| Header (`layout/header.php`) | `PortalHeader.tsx` | ⚠️ (missing balance top-up bell) |

---

## 5. Pages

### 5.1 Reseller Dashboard

Old: `dashboard/reseller.php`, `Dashboard::reseller`. New: `AdminDashboardPage.tsx`.

- [ ] Show reseller-specific KPIs when `role === 'resellerAdmin'`: **Remaining Fund** (`current_balance`), **Max Minus** (`credit_limit`), **Available Balance**, **Billing Mode** (`prepaid`/`postpaid`), and **Clients Running / Enabled / Disabled** (**UI** + **API** if `credit_limit` / `billing_type` not in `reseller_summary`)
- [ ] Employees Payment Report monthly bar chart (**UI** + **API**)

### 5.2 POPs Packages

Old: `reseller/userpackages.php`, `AllResellersPackage::index` / `updatePackage`. New: `PopPackagesPage.tsx` / `PackagesPage.tsx`.

- [ ] Allow `resellerAdmin` to view their assigned packages (wholesale `price` vs `selling_price`, `preview` days) and update **only** `selling_price` and `preview` (**API** in `pop_price_list.rs` + **UI** nav/ACL)

### 5.3 POP Funding & POP Transactions

Old: `resellerFunding/index.php`, `transactions.php`. New: `PopFundingPage.tsx`, `PopTransactionsPage.tsx`.

- [ ] Expose `POP Funding` and `POP Transactions` in `admin.ts` for `resellerAdmin` without requiring `Resellers` permission (**UI** + **API**)
- [ ] Hide the "Record Funding" form on `PopFundingPage.tsx` when `role === 'resellerAdmin'` (since Rust blocks self-funding) (**UI**)
- [ ] Wire `PopTransactionsPage.tsx` for `resellerAdmin` to `GET /v1/resellers/{id}/transactions` (per-customer package deductions) instead of `GET /v1/pops` + `/funding` (**UI**)

### 5.4 Self Recharge, My Payment & Theme Studio

- [ ] Allow `resellerAdmin` on `GET /v1/reseller/payments/{rid}` (`lane_i.rs:488`) so `/admin/payment` does not 403 (**API**)
- [ ] Show `Self Recharge` (`/admin/subscription`) in active `resellerAdmin` sidebar (not only `expiredOnly: true`) and add `resellerAdmin` to `Theme Studio` in `admin.ts` (**UI**)
- [ ] Remove blocked routes (`Reports`, `Cash Book`, `Settings`) from `resellerAdmin` visibility in `admin.ts` so sidebar never shows links that redirect to 403 (**UI**)

### 5.5 Header

- [x] Reseller Wallet Balance pill (`GET /v1/reseller/me`) in `PortalHeader.tsx`
- [ ] Balance Top-up Notifications bell (`countResellerFundNotifications`) linking to `/admin/pop/funding` (**API** + **UI**)

---

## 6. Owner decisions

| # | Question | Old app (`isp-core`) | New app now (`isppaybd_v2`) |
|---|---|---|---|
| 1 | Can a `resellerAdmin` self-fund via `POP Funding`? | yes (`ResellerFunding::save`) | blocked in Rust (`pop/api/funding.rs:360`); only parent/admin can fund |
| 2 | Should expired `resellerAdmin` see `Self Recharge` & `My Payment`? | sidebar only showed Logout | `EXPIRED_ALLOWED_PREFIXES` allows `/admin/subscription` & `/admin/payment` |
| 3 | Should `resellerAdmin` see `Routers`, `Uplinks`, `IP Pools`, `Push`? | hidden from `resellerAdmin` | allowed in `admin.ts` (`roles: ['admin', 'resellerAdmin']`) |
