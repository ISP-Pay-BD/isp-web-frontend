# Super Admin portal: parity with the old PHP app

Rule: everything in `isp-core` must exist here and behave the same. Extra features are fine.

Compared against `isp-core` commit `1d3887f7`. Method: reading both codebases; nothing was clicked through in a browser.

Status: ✅ present (labels match, not yet tested) · ⚠️ partly missing · ❌ mostly missing · ? not compared field by field

## Page map

| Old page | New route | Status |
|---|---|---|
| Dashboard (`dashboard/admin`) | `/platform/dashboard` | ? |
| Tenant Portals | `/platform/tenants` | ⚠️ |
| Create / edit portal | `/platform/tenants/new` | ⚠️ |
| Second Admins | `/platform/admins` | ✅ (see open points) |
| Add admin (`admins/add`) | dialog on `/platform/admins` | ? |
| Admin details / edit | `/platform/admins/[id]` | ⚠️ |
| Admin subscription and wallet | dialog + `/platform/admins/[id]/billing` | ⚠️ |
| Admin Packages | `/platform/admins/packages` | ? |
| Product Showcase | `/platform/showcase` | ⚠️ |
| Templates / Blog / Reviews | `/platform/templates`, `/blogs`, `/reviews` | ? |
| AI Knowledge Base | `/platform/ai-knowledge` | ✅ |
| Platform Revenue | `/platform/revenue` | ⚠️ |
| Contact Info | `/platform/contacts` | ⚠️ |
| Customers Payment | `/platform/customer-payments` | ? |
| Admin Support Tickets | `/platform/support-tickets` | ⚠️ |
| Push Notifications | `/platform/push` | ? |
| Plugins & Addons | `/platform/plugins` | ? |
| File Manager | `/platform/file-manager` | ❌ |
| Redis & Logs | `/platform/redis-logs`, `/platform/cron` | ⚠️ |
| User Access Management | `/platform/user-access` | ⚠️ |
| Software Settings | `/platform/settings/software`, `/system` | ⚠️ |
| WhatsApp (6 pages) | `/platform/whatsapp/*` | ❌ |
| My Profile / Change Password | none | ❌ |
| Theme Studio (header) | only `/admin/theme-studio` | ❌ for super admin |
| Free user requests (header bell) | only `/admin/customers/free-requests` | ❌ for super admin |
| Tenant portal details | `/platform/tenants/[id]` | ? |
| Public subscription payment page (`subscription/{id}`) | none | ❌ |

Checked against `app/Config/Routes.php` (GET routes that render a view) as well as the menu and header.
News, movie server and shop management open for super admin by URL in the old app but are not in its menu; they are listed under the tenant admin portal.

## Gaps

### Header and account
- [ ] New Leads dropdown (count, last 5, link to inbox leads)
- [ ] My Profile and Change Password for super admin
- [ ] Free user requests bell: check whether the generic bell covers it

### Second Admins list
- [x] Filters: package, payment, connection status, customer count, sort, reset
- [x] Columns: ID, serial, customer counts, registered, auto disconnect, connection status
- [x] Expire date with days left / days expired; trial days badge
- [x] Actions: copy subscription link, routers
- [x] Select all and bulk delete
- [x] Excel export
- [x] Sticky action column toggle
- [x] Maintenance toggle

Open points (behaviour differs from PHP):
- [ ] Copied link opens `/admin/subscription` (login required); PHP's `subscription/{id}` is public
- [ ] Routers is a read-only list; PHP opens router management
- [ ] Delete removes only the admin; PHP also hard-deletes their resellers and customers. Owner to decide
- [ ] Auto disconnect is stored but no job acts on it for admins

### Admin edit
- [x] Mobile, area, address, auto disconnect, confirm password
- [ ] Avatar upload
- Area list is the admin's own tenant; PHP lists all areas
- Discount is on the PHP form but PHP never saves it, so it was not added

### Admin details
- [x] Edit and Login as Admin buttons
- [x] Admin ID, address, routers list
- [x] Invoice, month and total on payments; total on funding
- [x] Actor and IP on subscription history
- [ ] Avatar
- [ ] Organization box: NID, district, discount (no such fields in the new database)
- [ ] Funding columns: invoice, received amount, method, status (the wallet ledger does not store them)

### Admin subscription and wallet
- [x] Payment amount and paid via; an active paid update records revenue
- [x] Trial mode saves the trial end date (the API used to drop it)
- [x] Quick buttons: 7d / 14d trial, +30d, +1 year
- [x] Manual wallet adjustment
- [ ] Recent wallet transactions table
- [ ] Requested-plan-at-registration note
- [ ] Revenue record uses the current month; PHP uses the renewal date's month

### Tenants
- [ ] Logo upload, trial days, owner billing mode on the form

### Product Showcase
- [ ] Image upload, caption and ordering inside a category
- [ ] Integrations (add, edit, logo)

### Revenue
- [ ] Filters (name, admin, package, month/year, status, payment type, period, exclude PAYG)
- [ ] Payment records table and admins-by-package table

### Contact Info
- [ ] Delete and bulk delete

### Support tickets
- [ ] New ticket, delete, transfer, bulk select, edit category and priority

### File Manager
- [ ] New folder, edit, download, delete (new page is read-only)

### Redis & Logs
- [ ] Redis key browser (search, category, TTL, full value)

### User Access
- [ ] Custom access: create, edit, bulk delete

### Software Settings
- [ ] SMTP, email, SMS gateway setup, payment gateway, RADIUS tabs

### WhatsApp
- [ ] Inbox with leads, templates, message log, opt-ins, campaigns (all six routes show one WAHA form)
- [ ] Per-admin Meta / WAHA / AI bot settings

The new app hid these on purpose: the tenant APIs answer 403 for the platform owner. Restoring them needs platform-scoped APIs.

## Do not copy as is

- Admin details in the old app shows the admin's password. That requires storing it readably. Offer "set new password" instead unless the owner decides otherwise.
- The old active-customer export includes PPPoE passwords. The new one leaves them out.
