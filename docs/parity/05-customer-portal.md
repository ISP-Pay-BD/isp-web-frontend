# Customer (`user`) portal: parity with the old PHP app

The implementation spec for the customer (`/customer`) portal compared against `isp-core`.

**Rule:** every section, card, column, filter, field, button, modal and action visible to `user` in `isp-core` must exist here and behave the same. Extra features are fine.

**Source:** `isp-core` commit `7044331`. Everything below comes from reading both codebases (`isp-core`, `isp-web-frontend`, `isppaybd_rust`). Nothing was clicked through in a browser or run against a database, so "present" means "the code is there", not "tested".

| Mark | Meaning |
|---|---|
| ✅ | present |
| ⚠️ | partly missing |
| ❌ | mostly missing |
| 🔴 | broken now |
| **UI** | the API already exists; frontend work only |
| **API** | needs backend work too |

Paths: old views are under `isp-core/app/Views/`, controllers under `isp-core/app/Controllers/`, new screens under `isp-web-frontend/src/features/customer/`, API under `isppaybd_rust/src/modules/`. All API paths are relative to `/api/v1`.

---

## 1. How to implement / verify one page

1. Compare `isp-core` `Views/dashboard/user.php` and `sidebar.php` (`$currentRole === 'user'`, both active and `status === 'inactive'` expired flows) against `src/config/navigation/customer.ts` and `src/app/(portal)/customer/*`.
2. Verify both active and expired session menus (`CustomerPackagesPage`, `CustomerSubscriptionPage`, `CustomerPaymentsPage`).
3. Frontend conventions: TanStack Query, react-hook-form + Zod, `t('key', 'English')` with Bangla translations in `src/i18n/messages/bn/`.

**Done when**
- every item in the section is ticked or listed under "Owner decisions";
- each action was clicked in a browser as a `user` account against MySQL;
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and `cargo test` pass.

---

## 2. Fix first: broken / stubbed now ⚠️

No method/path/field mismatches (🔴) were found across the 28 customer routes in `isp-web-frontend`. Two v2-only router self-service actions are currently stubbed in Rust:

- [ ] **Wi-Fi SSID/Password change (`/customer/router/wifi`).** `POST /v1/customer/router-control/wifi` (`router_control::api::customer::customer_wifi`) unconditionally returns `422` (`WIFI_UNSUPPORTED_MSG`). Implement router/ACS Wi-Fi push or hide/disable the form when unsupported (**API** / **UI**).
- [ ] **Connected device block/unblock (`/customer/router/devices`).** `POST /v1/customer/device/{block|unblock}` (`portal::api::self_service`) returns `status: "pending"` with manual router-admin instructions instead of executing a remote CPE block (**API**).

---

## 3. Order of work

| Phase | What | Pages |
|---|---|---|
| P0 | None (0 broken contract mismatches) | — |
| P1 | Browser & MySQL click-through verification | All 19 `isp-core` parity routes + expired session flow |
| P2 | v2 Router self-care completion (optional) | `/customer/router/wifi`, `/customer/router/devices` |

---

## 4. Page map

| Old page (`isp-core`) | New route (`isp-web-frontend`) | Status |
|---|---|---|
| Dashboard (`Views/dashboard/user.php`) | `/customer/dashboard` | ✅ |
| My Subscription (`subscription`) | `/customer/subscription` | ✅ |
| User's Packages (`admins/packages`) | `/customer/packages` | ✅ (`expiredOnly: true` in nav) |
| My Payment (`payment`) | `/customer/payments` | ✅ |
| Manual / Make Payment (`payment/make-payment/{id}`) | `/customer/payments/pay` | ✅ |
| Invoice Print (`invoice/print/{id}`) | `/customer/payments/[id]/invoice` | ✅ |
| Support Tickets (`support-tickets`, `new`, `details`) | `/customer/support`, `/new`, `/[id]` | ✅ |
| Remote Support (`remote-support`) | `/customer/remote-help` | ✅ |
| Referrals & Rewards (`my-rewards`) | `/customer/rewards` | ✅ |
| News & Notices (`news`) | `/customer/news` | ✅ |
| Live TV & Movies (`movie-servers`) | `/customer/movies` | ✅ |
| Shop (`shop`) | `/customer/shop` | ✅ |
| My Profile (`profile`) | `/customer/profile` | ✅ |
| Change Password (`change-password`) | `/customer/change-password` | ✅ |
| Theme Studio (`theme-studio`) | `/customer/theme` | ✅ |
| Give Review (`admin/my-review`) | `/customer/review` | ✅ |
| Header (`layout/header.php`) | `PortalHeader.tsx` | ✅ |

New v2-only pages (keep): `/customer/payments/auto-pay`, `/customer/help`, `/customer/experience`, `/customer/fix-wifi`, `/customer/router`, `/customer/router/devices` (⚠️ stub), `/customer/router/wifi` (⚠️ 422 stub), `/customer/guest-wifi`, `/customer/guest-wifi/speed`, `/customer/parental-control`.

---

## 5. Pages

### 5.1 Dashboard, Subscription, Packages & Payments

- [x] Dashboard (`CustomerDashboardPage`): plan card, live usage, support contact, notices, quick-fix session reset
- [x] Subscription (`CustomerSubscriptionPage`): renew with `redeem_points` support
- [x] Packages (`CustomerPackagesPage`): expired-session package selection & activation
- [x] Payments (`CustomerPaymentsPage`, `CustomerPayPage`, `CustomerInvoicePage`, `CustomerAutoPayPage`): history, manual pay, signed pay link, invoice print, auto-pay

### 5.2 Support, Services, Rewards & Account

- [x] Support Tickets (`/customer/support`, `/new`, `/[id]`) & Remote Help (`/customer/remote-help` with live chat)
- [x] Shop (`/customer/shop`), News (`/customer/news`), Movies (`/customer/movies`), Rewards (`/customer/rewards`)
- [x] Profile (`/customer/profile`), Change Password (`/customer/change-password`), Theme (`/customer/theme`), Review (`/customer/review`)

### 5.3 v2 Self-Care (Router, Fix Wi-Fi, Guest Wi-Fi, Parental Control)

- [x] `/customer/fix-wifi`, `/customer/experience`, `/customer/help`, `/customer/guest-wifi`, `/customer/guest-wifi/speed`, `/customer/parental-control`
- [ ] Implement or gate `/customer/router/wifi` (`422` stub) and `/customer/router/devices` (manual instruction stub) (**API** / **UI**)

---

## 6. Owner decisions

| # | Question | Old app (`isp-core`) | New app now (`isppaybd_v2`) |
|---|---|---|---|
| 1 | Should `/customer/router/wifi` and `/customer/router/devices` stay visible while stubbed in Rust? | not in `isp-core` | visible in `/customer/router/*` (`wifi` returns 422; `devices` returns manual steps) |
