# Super Admin portal: parity with the old PHP app

The implementation spec for bringing the super admin portal up to the old app, page by page.

**Rule:** every section, card, column, filter, field, button, modal and action in `isp-core` must exist here and behave the same. Extra features are fine.

**Source:** `isp-core` commit `1d3887f7`. Everything below comes from reading both codebases. Nothing was clicked through in a browser or run against a database, so "present" means "the code is there", not "tested". Items marked **verify** were not confirmed.

| Mark | Meaning |
|---|---|
| ✅ | present |
| ⚠️ | partly missing |
| ❌ | mostly missing |
| 🔴 | broken now |
| **UI** | the API already exists; frontend work only |
| **API** | needs backend work too |

Paths: old views are under `isp-core/app/Views/`, new screens under `isp-web-frontend/src/features/`, API under `isppaybd_rust/src/modules/`. All API paths are relative to `/api/v1`.

---

## 1. How to implement one page

1. Open the old view **and** its controller method. Row action buttons are often built in the controller, not the view.
2. List every item on the old page against the new one (use the page's section below, then re-check the source).
3. For each write action, copy the controller's validation, permission check and side effects (revenue records, status changes, files deleted).
4. Check the API **method, path and every field name** the screen sends. Unknown JSON fields are silently ignored by the backend, so a form can "save" while dropping data.
5. Frontend conventions: thin route in `src/app/`, code in `src/features/platform/<module>/`, TanStack Query, react-hook-form + Zod, shared `DataTable`, `<Badge tone>` for status colours, `t('key', 'English')` with a Bangla message for every key.
6. Read `node_modules/next/dist/docs/` before using a Next.js API; this version differs from older ones.

**Done when**
- every item in the section is ticked or listed under "Owner decisions";
- each action was clicked in a browser against a real database and the saved row was checked;
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and `cargo test` pass.

---

## 2. Fix first: broken now 🔴

Found by comparing the frontend's API calls with the backend routes (90 calls checked; calls built from variables were not covered).

- [ ] **Edit portal.** Frontend sends `PUT /platform/tenants/{id}`; the backend only has `PATCH`.
- [ ] **Edit portal drops fields.** `UpdateTenantRequest` accepts only `name`, `allow_phone_login`, `branding_json`. The form also sends slug, plan, colours, status, notes and owner name/email/mobile.
- [ ] **Create portal drops fields.** `notes` and `address` are not in `CreateTenantRequest`.
- [ ] **Suspend / activate portal.** Frontend sends `PATCH /platform/tenants/{id}/status`; the backend only has `POST`.
- [ ] **Admin packages use the wrong API.** The form's field names (`price`, `pricing_type`, `plan_type`, `features_text`…) match `/platform/packages`, but the frontend calls `/platform/admin-packages`, which expects `code`, `price_cents`, `billing_model`. Delete has no route there at all. Point list, create, update and delete at `/platform/packages`.

---

## 3. Order of work

| Phase | What | Pages |
|---|---|---|
| P0 | Broken actions | section 2 |
| P1 | **UI** only | Showcase images and integrations, contact delete, tenant logo, wallet ledger, change password, My Profile, Theme Studio, push ISP picker and reach |
| P2 | Small **API** work | Tenant form, support tickets, revenue, dashboard, customer payments, Redis / logs / cron / backup, user access |
| P3 | Large | Software settings tabs, WhatsApp, file manager, public subscription page |

---

## 4. Page map

| Old page | New route | Status |
|---|---|---|
| Dashboard | `/platform/dashboard` | ⚠️ |
| Tenant Portals list | `/platform/tenants` | 🔴 |
| Create / edit portal | `/platform/tenants/new`, `/[id]/edit` | 🔴 |
| Portal details | `/platform/tenants/[id]` | ⚠️ |
| Second Admins | `/platform/admins` | ✅ open points |
| Add admin | dialog | ⚠️ decision |
| Admin details / edit | `/platform/admins/[id]` | ⚠️ |
| Admin subscription and wallet | dialog, `/[id]/billing` | ⚠️ |
| Admin Packages | `/platform/admins/packages` | 🔴 |
| Product Showcase | `/platform/showcase` | ⚠️ |
| Templates, Blog, Reviews | `/platform/templates`, `/blogs`, `/reviews` | ✅ minor |
| AI Knowledge Base | `/platform/ai-knowledge` | ✅ |
| Platform Revenue | `/platform/revenue` | ❌ |
| Contact Info | `/platform/contacts` | ⚠️ |
| Customers Payment | `/platform/customer-payments` | ⚠️ |
| Support Tickets | `/platform/support-tickets` | ⚠️ |
| Push Notifications | `/platform/push` | ⚠️ |
| Plugins & Addons | `/platform/plugins` | ⚠️ minor |
| File Manager | `/platform/file-manager` | ❌ |
| Redis, Logs, Cron, Backup | `/platform/redis-logs`, `/cron` | ⚠️ |
| User Access | `/platform/user-access` | ⚠️ |
| Software Settings | `/platform/settings/software`, `/system` | ⚠️ |
| WhatsApp (6 pages) | `/platform/whatsapp/*` | ❌ |
| My Profile, Change Password | none | ❌ |
| Theme Studio | only in `/admin` | ❌ |
| Free user requests | only in `/admin` | ❌ |
| Header notifications | header | verify |
| Public subscription page | none | ❌ |

Checked against `app/Config/Routes.php` (GET routes that render a view) as well as the menu and header. News, movie server and shop management open for super admin by URL in the old app but are not in its menu; they belong to the tenant admin spec.

New pages with no old equivalent (keep): engines, hierarchy, metering, registrations, SLA, tenant health, maintenance.

---

## 5. Pages

### 5.1 Dashboard

Old: `dashboard/admin.php` (`dashboard/sAdmin.php` is the **tenant** dashboard, not this one). New: `platform/dashboard`.

Old widgets:
- **Key metrics:** Total Admins, Active Admins, Trial Admins, Inactive Admins, Active Packages
- **Platform revenue:** Total, This month, Last month, Pending; button "Full revenue report"
- **Monthly revenue** chart
- **Admins by package**, with a link to Packages
- **Platform overview** (hidden by default)
- **Customize:** show, hide and reorder widgets; empty state when all are hidden

New already has: tenant count, collected this month, open tickets, subscribers, revenue trend, quick links, top tenants, recent contacts.

- [ ] Admin counts (total, active, trial, inactive) and active packages — verify what `GET /platform/stats` returns
- [ ] Total, last month and pending revenue
- [ ] Admins by package
- [ ] Customize widgets (**UI**)

### 5.2 Tenant portals: list

Old: `tenants/index.php`, `Tenants::index`. New: `platform/tenants/pages/TenantsListPage.tsx`.

Old: columns #, Company, Portal URL, Owner, Plan, Status, Created, Actions · filters search, status, per page · actions details, edit, suspend/activate, delete, Create Portal.

- [ ] 🔴 Suspend / activate (section 2)
- [ ] Created column (**UI**)

### 5.3 Tenant portal: create and edit

Old: `tenants/form.php`, `tenants/partials/_portal_login_editor.php`, `Tenants::store/update`. New: `TenantFormPage.tsx`.

| Group | Old fields | Missing in new |
|---|---|---|
| Company | name*, subdomain*, plan, primary colour, status, logo, internal notes | logo |
| Owner | new or link existing Second Admin; name*, email*, mobile*, password*, subscription package, address | — |
| Billing | initial mode (Free Trial / Paid Active Cycle), trial days | both |
| Login page | use default (checkbox), left artwork (3 styles), headline, highlighted phrase, subtitle, card heading, card subheading, feature bullets (icon + text), 3 trust badges (value + label), **live preview** | all |

- [ ] 🔴 Edit saves, and no field is dropped (section 2)
- [ ] Logo upload and replace; old file removed (**UI**, `POST /platform/tenants/{id}/logo`)
- [ ] Billing mode and trial days on create (**API**)
- [ ] Login page editor with preview (**API**: store in `branding_json`; reuse `system-settings/components/LoginPortalSection.tsx`) and make the tenant's login page read it — verify

### 5.4 Tenant portal: details

Old: `tenants/details.php`. New: `TenantDetailPage.tsx`.

Old: overview (company, subdomain, portal URL, plan, brand colour, created, updated, notes) · owner (name, email, mobile, account, subscription) · "How it works" box · Suspend/Activate, Edit branding, Owner profile.

- [ ] 🔴 Suspend / activate (section 2)
- [ ] "Owner profile" link to `/platform/admins/[id]` (only Billing is linked)
- [ ] "How it works" note

### 5.5 Second Admins

Old: `SecondAdmin/index.php`, `Admin::fetch`. New: `platform/admins/pages/AdminsListPage.tsx`.

- [x] Filters: package, payment, connection status, customer count, sort, reset
- [x] Columns: serial, ID, name with trial badge, company, customers, package, mobile, email, registered, expiry with days left/expired, payment, auto disconnect, connection, account switch, last login
- [x] Actions: details, copy subscription link, update subscription, login as, edit, routers, billing, export, delete
- [x] Select all, bulk delete, Excel/CSV export, sticky action column, maintenance toggle

**Deploy step:** run migration `20261209000001_users_auto_disconnect.sql` before this code, or the list and details queries fail.

Open points:
- [ ] Copied link opens `/admin/subscription` (login required); the old link is public (5.28)
- [ ] Routers is a read-only list; the old app opens router management
- [ ] Auto disconnect is stored but no job acts on it for admins (**API**)
- [ ] Delete scope: see "Owner decisions"

### 5.6 Add admin

Old route `admins/add` opens the POP/reseller form (`reseller/add.php`); no link to it was found in the list or menu. `SecondAdmin/add.php` has: name, mobile, email, password, confirm, national ID, organisation, division, district, upazila, reference name and mobile, address, package, customer types (PPPoE, Static, Hotspot).

New dialog: portal, name, email, username, password. Admins can also be created from Create Portal or public registration. See "Owner decisions".

### 5.7 Admin details

Old: `SecondAdmin/details.php`. New: `AdminDetailsPage.tsx`.

- [x] Edit, Subscription, Login as Admin
- [x] Admin ID, joined, account, subscription, package, last renewed, expiry, address
- [x] Customer totals and routers
- [x] Payments tab data (invoice, amount, method, month, status, date, total), funding total, subscription history with actor and IP
- [ ] Avatar
- [ ] Organisation box: organisation name, NID, district, discount (the new database has no NID/district/discount)
- [ ] Funding columns invoice, received, method, status (the wallet ledger does not store them) (**API**)
- [ ] Separate "Paid" amount on payments (only one amount is stored)

### 5.8 Admin edit

Old: `SecondAdmin/edit.php`, `Admin::update`. New: `AdminFormDialog.tsx`.

- [x] Name, email, mobile*, area, address*, auto disconnect, password with confirm; mobile must be unique
- [ ] Avatar upload (**API**)
- Area list is the admin's own tenant; the old app lists all areas
- "Discount" is on the old form but the old controller never saves it, so it was left out

### 5.9 Admin subscription and wallet

Old: `SecondAdmin/admin_subscription.php`, `Admin::updateSubscription/walletAdjust/switchBillingMode`.

- [x] Package, mode (paid/trial), start, trial end, expiry, amount, paid via (Manual, Cash, bKash, Nagad, Bank)
- [x] Quick buttons 7d/14d trial, +30d, +1 year
- [x] Active paid update records revenue; trial saves the trial end
- [x] Manual wallet adjustment; switch to Pay-As-You-Go or a fixed plan
- [ ] Recent transactions table: date, type, amount, balance, description (**UI**, `GET /platform/tenants/{id}/wallet`)
- [ ] "Requested plan at registration" note
- [ ] Revenue is recorded in the current month; the old app uses the renewal date's month (**API**)

### 5.10 Admin Packages

Old: `SecondAdmin/package.php`, `Admin::savePackage/updatePackage/deletePackage/savePricingSettings`. New: `AdminPackagesPage.tsx`.

Old: yearly discount card (months free, percent shown) · fields plan type (fixed / PAYG / custom), name, customer limit (0 = unlimited), price, pricing type (weekly/monthly/yearly), base fee, per-customer rate, minimum top-up, add-ons JSON `[{key,label,price}]`, assigned tenant, trial days, visibility, sort order, preview days, features (`+` included, `-` excluded), active · delete with confirm.

Rules: name required; pricing type required unless PAYG.

- [ ] 🔴 Use `/platform/packages` (section 2), then verify every field round-trips
- [ ] Add-ons editor (**API**)

### 5.11 Product Showcase

Old: `SecondAdmin/product_showcase.php`, `ProductShowcase`. New: `platform/showcase`.

Old: **categories** (name, slug, images, sort, status; fields name, bullets, sort, status) · **images** per category (upload with caption, delete, drag then "Save order"; PNG/JPG/JPEG/GIF/WebP, max 2 MB) · **integrations** (logo, name, type; fields name 2–150 chars*, type Core Rail / Also connects*, description ≤1000, logo, icon class ≤100, sort, status). Deleting a category deletes its images.

- [x] Category (section) create, edit, delete
- [ ] Image upload, caption, delete, reorder (**UI**, `/platform/showcase/images`, `/images/reorder`, `/{id}/images`)
- [ ] Integrations create, edit, delete, logo (**UI**, `/platform/showcase-integrations`)

### 5.12 Templates, Blog, Reviews

Old: `templates/admin_index.php`, `blog/admin_index.php`, `reviews/admin_index.php`. New: `platform/content-cms`.

Fields, filters and actions are all present.
- [ ] Image upload limit differs: old 3 MB including SVG, new 2 MB without SVG. Keep SVG out unless it is sanitised.

### 5.13 AI Knowledge Base

Old: `admin/ai_knowledge/index.php`. New: `platform/ai-knowledge`. Present: list, search, category and status filters, create, edit, delete, toggle, test question.

### 5.14 Platform Revenue

Old: `SecondAdmin/revenue.php`, `Admin::revenueFetch/revenuePackageStats`. New: `platform/revenue` (summary cards, trend, method split, value by package).

**Tab "Payment records"**
- Filters: name/email/invoice, Second Admin, package, exclude PAYG, month, year, status (default successful), payment type (all / gateway / manual / wallet); Apply, Clear, This month
- Totals for the filtered result
- Columns: #, invoice, admin, email, package, month, amount, paid via, status, paid at

**Tab "Admins by package"**
- Period: single month, month range or all time; from/to month and year; payment status
- Period summary
- Columns: package, occupied now, period payments, admins paid, period amount

- [ ] Both tabs with all filters (**API**: `GET /platform/revenue` takes no parameters; `GET /platform/invoices` exists — verify its filters)

### 5.15 Contact Info

Old: `auth/contact_fetch.php`, `Admin::contactfetch/contactfetchall/contactdelete`. New: `platform/contacts`.

Old: columns #, name, phone, email, message, inquiry type, created, updated, action · view modal · delete · Delete Selected.

- [x] Name, contact, message, type, created date; search and status (new, extra)
- [ ] Delete and bulk delete with confirm (**UI**, `DELETE /platform/contacts/{id}`)
- [ ] Updated date

### 5.16 Customers Payment

Old: `payments/customer/all.php`. New: `admin/customer-payments` (shared with the tenant admin portal, so changes affect both). `CustomerPaymentsPage.tsx` had uncommitted work in progress when this was written.

Old: columns #, invoice ID, CID, customer, amount, package price, month, invoice date, payment date, paid to, paid via, Trx ID, status, action · Apply/Clear filters, New Payment, Manual Invoice, Delete Selected.

Manual Invoice modal: company name, mobile, address · customer, with name/mobile/email/address overrides · invoice ID (blank = automatic), amount, month.

- [ ] Columns CID, package price, month, invoice date, payment date, paid to (**API** if the list does not return them)
- [ ] Manual invoice: company details, customer overrides, invoice ID (**API**)
- [ ] Verify the super admin actually sees rows (`/payments` is tenant-scoped)

### 5.17 Support Tickets

Old: `tickets/all.php`, `new.php`, `details.php`, `edit.php`, `SupportTicket`. New: `platform/support`.

Old: tabs All, Open, Processing, Closed · select all · New, Transfer, Delete · quick status · **new ticket:** subject*, category*, priority*, employee, message* · **details:** thread, reply, transfer · **edit:** subject*, category*, priority*, remarks, status*.

- [x] List, status filter, search, thread, reply, status change
- [ ] New ticket (**API**)
- [ ] Edit subject, category, priority, remarks (**API**)
- [ ] Delete and bulk delete (**API**)
- [ ] Transfer, single and bulk (**API**)

### 5.18 Push Notifications

Old: `push_notifications/index.php`, `PushNotifications`. New: `admin/push/pages/PushCampaignPage.tsx`.

Old: title, message, **ISP** (all or one), send to (audience), **users** (pick people), opens on tap (list of app screens), image URL · live reach count · test · confirm · history: notification, audience, status, reached, sent by, date · refresh, pagination.

- [x] Title, message, audience, link, image, test, confirm, history
- [ ] ISP picker (**UI**, `GET /push/tenants`)
- [ ] Reach count (**UI**, `GET /push/recipients`)
- [ ] Pick specific users (backend accepts `target_user_ids`)
- [ ] App screen dropdown instead of free text
- [ ] "Sent by" column, pagination, refresh
- [ ] Status badge is always green; colour it by the real status
- [ ] Text is hardcoded English; move it to `t()`

### 5.19 Plugins & Addons

Old: `plugins/index.php`. New: `platform/plugins`.

Old: category list · title*, category* (Mobile Applications, VAS, Network & Monitoring, SMS Gateway API, Payment Gateway API, Hardware Integration), description, price type*, price, billing cycle, image file.

- [x] Create, edit, delete, publish, price, billing cycle
- [ ] Image file upload (only path/URL today) (**UI**, `POST /platform/media`)
- [ ] Verify the same six categories are offered

### 5.20 File Manager

Old: `file-manager/index.php`, `FileManager`. New: `platform/file-manager` (list only).

Old: folder navigation · name, size, modified · view, edit (modal), download, delete (behind an "Enable Delete" switch) · New Folder, Refresh · some file types cannot be viewed, edited or downloaded.

- [ ] View, edit, download, delete, new folder (**API**)

Security requirements: super admin only; confine every path to one storage directory (resolve it, then check the prefix); never expose `.env`, keys or dotfiles; audit every write. The old app roots at the whole application folder — do not copy that.

### 5.21 Redis, Logs, Cron, Database

Old: `system/redis_inspector.php`, `RedisInspector`. New: `platform/settings` panels and `platform/cron`.

**Redis tab** (❌)
- [ ] Key browser: pattern, search, category, sort (newest, oldest, TTL high/low, category), per page; columns category, key, type, TTL, size, value; full-value modal (**API**: `/platform/redis/keys` takes only `pattern` and `limit`). Mask session tokens and secrets.

**Logs tab** (⚠️) — file, level, search, refresh, clear are present
- [ ] Max lines (50–1000, all), live stream (3 s), wrap lines, auto-scroll, count per level, copy visible
- [ ] Verify the download button

**Cron tab** (⚠️) — job, status, last run, duration, last error, run, reset locks are present
- [ ] Frequency, today's summary, output window after "Run", live refresh (4 s)

**Database tab** (⚠️) — export, backup list, download, delete, table list are present
- [ ] Export options: GZIP, add DROP TABLE, structure only (**API**)
- [ ] Export progress; data size and total size per table

### 5.22 User Access

Old: `access/default-access.php`, `custom-access.php`, `Access`. New: `platform/user-access`.

Old: **default access** per role (edit in a modal) · **custom access** per user: name, role, status; New Access, edit, Delete Selected. One entry per user; user and status required.

- [x] Default access per role
- [ ] Custom access list, create, edit, bulk delete (`/access`, `/access/{id}` exist; verify the super admin is allowed)

### 5.23 Software Settings

Old: `settings/software-settings.php`, `settings/pages/*`, `Settings::index`. New: `platform/settings/pages/SoftwareSettingsPage.tsx`, `platform/system-settings`.

| Old tab | Fields | New |
|---|---|---|
| General | app name, subtitle, support phone, support email, address, logo (≤4 MB), icon (≤2 MB) | ⚠️ no subtitle, address, logo, icon |
| SMTP | webmaster email, host, username, password, port, encryption | ❌ |
| Email | templates: reset request, reset success, ticket answered, ticket updated, expiry warning, expired | ❌ |
| SMS | default gateway, credentials per gateway, voice settings, balance check | ⚠️ balance check only |
| Payment | bKash, Nagad, SSLCommerz, EPS, ShurjoPay, PayStation: credentials, service charge, sandbox, enabled | ❌ |
| Cron | expiry notice days, SMS log retention, purge now | ⚠️ verify purge now |
| RADIUS | enable, server IP, shared secret | ❌ |
| Captive portal | enable, URL, proxy port, gateway IP, allowed domains, helpline | ✅ |
| App version | latest, minimum, force update, download URL, **APK upload**, R2 storage, dialog text, release notes, test download | ⚠️ no APK upload or test link |
| Login portal | platform login content and preview | ✅ |
| Theme Studio | see 5.26 | ❌ |

- [ ] General: subtitle, address, logo, icon (**API**)
- [ ] SMTP, Email, SMS, Payment, RADIUS tabs (**API**: the backend stores only the app version, captive portal, cron, login portal and shop groups)
- [ ] For each new setting, make the code that sends mail or SMS, takes payments or talks to RADIUS actually read it — verify what it reads today
- [ ] APK upload (**API**)

Secrets are write-only: never return them; blank means "keep".

### 5.24 WhatsApp

Old: `whatsapp/*.php`, `WhatsAppSettings`. New: all six platform routes show one shared WAHA server form. The tenant admin portal has all six screens, so reuse those components. The tenant APIs answer 403 for the platform owner, so every item here needs platform-scoped APIs (**API**).

- [ ] **Settings:** my platform account (connect Meta or WAHA, disconnect); global WAHA defaults; admin access table (Second Admin, contact, status, account) with search, access and account filters
- [ ] **Per admin:** Meta (phone number ID, display phone, WABA ID, verify token, access token, app secret); WAHA (QR, pairing code); AI bot name and instructions; switches active, AI auto-reply, utility, OTP, marketing; OTP channel (SMS only, WhatsApp only, either with fallback)
- [ ] **Inbox:** choose account; All, Leads, AI active; send; toggle AI; mark solved; auto refresh
- [ ] **Templates:** name, language, category, status, event key, Meta ID, preview, enabled; delete
- [ ] **Message log:** ID, phone, category, direction, template, status, billable, preview, time
- [ ] **Opt-ins:** add/update number; phone, opted in, source, in at, out at
- [ ] **Campaigns:** create draft (name, marketing template), launch with a "billable" confirm, stats

### 5.25 My Profile and Change Password

- [ ] My Profile (`profile/profile.php`): view contact, subscription, organisation; edit name, email, mobile, WhatsApp number, payment receive number, address; organisation name, national ID, customer types (`/users/me/profile` exists; verify it covers these fields)
- [ ] Change Password (`settings/change-password.php`): current, new, repeat (**UI**, `POST /users/me/password`)

### 5.26 Theme Studio

- [ ] Add it for super admin (**UI**: reuse `/admin/theme-studio`). Old: brand colours, density, presets, saved on the device.

### 5.27 Header and free user requests

Old header for super admin: unseen tickets, funding notices, free user requests, **New Leads** (count, last 5, link to inbox), shortcut menu (tenants, create portal, admins, packages, showcase, revenue, contacts), search, "Return to Super Admin" while logged in as someone else.

- [ ] Compare the new header item by item (verify)
- [ ] New Leads dropdown
- [ ] Free user requests page (`customers/free-requests.php`): ID, customer, email, reseller, temporary expiry, request date, status; Approve, Reject
- [ ] A way back to the super admin session after "Login as" (today the user signs in again)

### 5.28 Public subscription page

Old: `subscription/{id}`, `Subscription::index`, opened without login from the copied link.

- [ ] Public renewal and payment page (**API**). Use an unguessable signed token, not the numeric ID.

---

## 6. Owner decisions

| # | Question | Old app | New app now |
|---|---|---|---|
| 1 | What should deleting an admin remove? | hard-deletes the admin, their resellers and customers | soft-deletes the admin only |
| 2 | Should "Add admin" collect NID, organisation, location and references? | has those forms | five fields |
| 3 | Show the admin's password? | yes, stored readably | no; "set new password" |
| 4 | Include PPPoE passwords in the customer export? | yes | no |
| 5 | Should the file manager reach application files? | whole app folder | proposal: storage folder only |

Until decided, the safer behaviour in the right-hand column stays.
