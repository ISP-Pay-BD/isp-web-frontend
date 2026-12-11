import { http } from '../client';
import { camelizeKeys, num, str } from '../case';
import type {
  AdminBilling,
  AdminListSummary,
  AdminPackageInput,
  AdminPackageTier,
  AdminPackagesPayload,
  BillingPackageOption,
  ContactSummary,
  ImpersonationResult,
  MeteringRow,
  MeteringSummary,
  PageResultOf,
  PlatformAdminUser,
  PlatformContact,
  PlatformDashboardStats,
  PlatformFileItem,
  PlatformLogsPayload,
  PlatformPluginItem,
  PlatformRevenue,
  PlatformSoftwareSettings,
  PlatformTenant,
  PlatformTenantDetail,
  PluginInput,
  PluginSummary,
  ProductShowcaseItem,
  ShowcaseInput,
  SlaRow,
  SupportTicketDetail,
  SupportTicketRow,
  SupportTicketSummary,
  TenantFormOptions,
  TenantHealth,
  TenantListSummary,
  TenantTicket,
} from '@/features/platform/types';

export type {
  PlatformPluginItem,
  PlatformRevenue,
  PlatformLogsPayload,
} from '@/features/platform/types';

type Raw = Record<string, unknown>;

/** Card shape of the admin product-showcase screen (kept for that screen). */
export interface LegacyShowcaseItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  category: 'Billing' | 'MikroTik' | 'Customer Portal' | 'Reporting';
  featured: boolean;
  views: number;
  createdAt: string;
}

/** Sidebar pin row shape. */
export interface SidebarPin {
  id: string;
  label: string;
  href: string;
  icon: string;
  order: number;
}

export interface ListParams {
  page?: number;
  perPage?: number;
  search?: string;
  [key: string]: string | number | undefined;
}

function query(params?: ListParams): Record<string, unknown> | undefined {
  if (!params) return undefined;
  const { perPage, search, ...rest } = params;
  const out: Record<string, unknown> = { ...rest };
  if (perPage) out.per_page = perPage;
  if (search) out.search = search;
  for (const k of Object.keys(out)) if (out[k] === '' || out[k] === undefined) delete out[k];
  return out;
}

async function page<T, S>(
  url: string,
  params: ListParams | undefined,
  mapItem: (row: Raw) => T,
  mapSummary: (raw: Raw) => S,
  signal?: AbortSignal,
): Promise<PageResultOf<T, S>> {
  const res = await http.getPage<Raw>(url, query(params), { signal });
  return {
    items: res.items.map(mapItem),
    total: res.meta.total,
    page: res.meta.page,
    perPage: res.meta.perPage,
    totalPages: res.meta.totalPages,
    summary: mapSummary((res.raw ?? {}) as Raw),
  };
}

const nullableStr = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
const nullableNum = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : num(v));

// ---------------------------------------------------------------- mappers

function mapContact(r: Raw): PlatformContact {
  const c = camelizeKeys<Raw>(r);
  return {
    id: str(c.id),
    name: str(c.name),
    company: str(c.company),
    email: str(c.email),
    phone: str(c.phone),
    source: str(c.source),
    inquiryType: str(c.inquiryType),
    pluginSlug: nullableStr(c.pluginSlug),
    status: (str(c.status, 'new') as PlatformContact['status']) || 'new',
    message: str(c.message),
    createdAt: str(c.createdAt),
  };
}

function mapTenant(r: Raw): PlatformTenantDetail {
  const t = camelizeKeys<Raw>(r);
  const branding = (r.branding_json ?? {}) as Raw;
  return {
    id: str(t.id),
    name: str(t.name),
    slug: str(t.slug),
    domain: str(t.domain),
    portalUrl: str(t.portalUrl),
    plan: nullableStr(t.plan),
    status: str(t.status) === 'suspended' ? 'suspended' : 'active',
    primaryColor: nullableStr(t.primaryColor ?? branding.primary_color),
    secondaryColor: nullableStr(t.secondaryColor ?? branding.secondary_color),
    logoUrl: nullableStr(t.logoUrl),
    notes: nullableStr(t.notes),
    ownerUserId: nullableNum(t.ownerUserId),
    ownerName: nullableStr(t.ownerName),
    ownerEmail: nullableStr(t.ownerEmail),
    ownerPhone: nullableStr(t.ownerPhone),
    ownerSubscriptionStatus: nullableStr(t.ownerSubscriptionStatus),
    customers: num(t.customers),
    monthRevenue: num(t.monthRevenue),
    createdAt: nullableStr(t.createdAt),
    updatedAt: nullableStr(t.updatedAt),
    resellers: num(t.resellers),
    employees: num(t.employees),
    ownerWillExpire: nullableStr(t.ownerWillExpire),
    organizationName: nullableStr(t.organizationName),
  };
}

function mapAdmin(r: Raw): PlatformAdminUser {
  const a = camelizeKeys<Raw>(r);
  return {
    id: str(a.id),
    name: str(a.name),
    email: str(a.email),
    phone: str(a.phone),
    role: str(a.role) === 'super_admin' ? 'super_admin' : 'admin',
    status: str(a.status) === 'active' ? 'active' : 'inactive',
    organizationName: nullableStr(a.organizationName),
    tenantId: nullableStr(a.tenantId),
    tenantSlug: nullableStr(a.tenantSlug),
    packageId: nullableNum(a.packageId),
    packageName: nullableStr(a.packageName),
    planType: nullableStr(a.planType),
    subscriptionStatus: nullableStr(a.subscriptionStatus),
    willExpire: nullableStr(a.willExpire),
    trialEndsAt: nullableStr(a.trialEndsAt),
    lastLoginAt: nullableStr(a.lastLoginAt),
    createdAt: nullableStr(a.createdAt),
  };
}

function mapPackage(r: Raw): AdminPackageTier {
  const p = camelizeKeys<Raw>(r);
  const features = (Array.isArray(p.features) ? (p.features as (string | Raw)[]) : []).map((f) =>
    typeof f === 'string' ? { label: f, included: true } : { label: str(f.label), included: f.included !== false },
  );
  return {
    id: str(p.id),
    name: str(p.name),
    priceBdt: num(p.priceBdt),
    pricingType: (str(p.billingCycle ?? p.pricingType, 'monthly') as AdminPackageTier['pricingType']) || 'monthly',
    planType: (str(p.planType, 'fixed') as AdminPackageTier['planType']) || 'fixed',
    maxCustomers: num(p.maxCustomers),
    previewDays: num(p.previewDays),
    baseFee: num(p.baseFee),
    perUserRate: num(p.perUserRate),
    minTopup: num(p.minTopup),
    trialDays: num(p.trialDays),
    isPublic: Boolean(p.isPublic),
    isActive: Boolean(p.isActive),
    sortOrder: num(p.sortOrder),
    assignedUserId: nullableNum(p.assignedUserId),
    features,
    featuresText: features.map((f) => `${f.included ? '+' : '-'} ${f.label}`).join('\n'),
    tenantCount: num(p.tenantCount),
  };
}

function mapBillingOption(r: unknown): BillingPackageOption {
  const p = camelizeKeys<Raw>(r);
  return {
    id: num(p.id),
    name: str(p.name),
    planType: str(p.planType, 'fixed'),
    priceBdt: num(p.priceBdt),
    pricingType: str(p.pricingType, 'monthly'),
    previewDays: num(p.previewDays),
  };
}

function mapBilling(r: Raw): AdminBilling {
  const b = camelizeKeys<Raw>(r);
  const wallet = b.wallet as Raw | null;
  const est = b.paygEstimate as Raw | null;
  return {
    adminId: str(b.adminId),
    name: str(b.name),
    email: str(b.email),
    organizationName: nullableStr(b.organizationName),
    mode: (str(b.mode, 'none') as AdminBilling['mode']) || 'none',
    package: b.package ? mapBillingOption(b.package) : null,
    billingType: nullableStr(b.billingType),
    subscriptionStatus: nullableStr(b.subscriptionStatus),
    willExpire: nullableStr(b.willExpire),
    trialEndsAt: nullableStr(b.trialEndsAt),
    wallet: wallet ? { balanceBdt: num(wallet.balanceBdt), graceUntil: nullableStr(wallet.graceUntil) } : null,
    paygEstimate: est
      ? {
          baseFee: num(est.baseFee),
          perUserRate: num(est.perUserRate),
          customers: num(est.customers),
          usageCost: num(est.usageCost),
          monthlyTotal: num(est.monthlyTotal),
          minTopup: num(est.minTopup),
        }
      : null,
    availablePackages: Array.isArray(b.availablePackages) ? b.availablePackages.map(mapBillingOption) : [],
  };
}

function mapTicketRow(r: Raw): SupportTicketRow {
  const t = camelizeKeys<Raw>(r);
  return {
    id: str(t.id),
    subject: str(t.subject),
    category: str(t.category),
    priority: (str(t.priority, 'low') as SupportTicketRow['priority']) || 'low',
    status: (str(t.status, 'opened') as SupportTicketRow['status']) || 'opened',
    viewed: Boolean(t.viewed),
    createdAt: str(t.createdAt),
    requesterId: nullableStr(t.requesterId),
    requesterName: nullableStr(t.requesterName),
    requesterRole: nullableStr(t.requesterRole),
    tenantName: nullableStr(t.tenantName),
    tenantId: nullableStr(t.tenantId),
    tenantSlug: nullableStr(t.tenantSlug),
  };
}

function mapTicketDetail(r: Raw): SupportTicketDetail {
  const t = camelizeKeys<Raw>(r);
  const messages = Array.isArray(t.messages) ? (t.messages as Raw[]) : [];
  return {
    ...mapTicketRow(r),
    requesterEmail: nullableStr(t.requesterEmail),
    requesterPhone: nullableStr(t.requesterPhone),
    remarks: nullableStr(t.remarks),
    messages: messages.map((m) => ({
      id: str(m.id),
      senderId: nullableStr(m.senderId),
      senderName: str(m.senderName),
      senderRole: (str(m.senderRole, 'staff') as SupportTicketDetail['messages'][number]['senderRole']) || 'staff',
      body: str(m.body),
      sentAt: str(m.sentAt),
    })),
  };
}

function mapSettings(r: Raw): PlatformSoftwareSettings {
  const s = camelizeKeys<Raw>(r);
  return {
    appName: str(s.appName),
    supportEmail: str(s.supportEmail),
    supportPhone: str(s.supportPhone),
    yearlyDiscountMonths: num(s.yearlyDiscountMonths),
    yearlyDiscountPercent: num(s.yearlyDiscountPercent),
    primaryBrandColor: str(s.primaryBrandColor),
    sessionTimeoutMinutes: num(s.sessionTimeoutMinutes),
    allowSelfRegistration: Boolean(s.allowSelfRegistration),
    notificationWebhookUrl: str(s.notificationWebhookUrl),
    privacyPolicy: str(s.privacyPolicy),
    termsOfService: str(s.termsOfService),
    maintenanceMode: Boolean(s.maintenanceMode),
    maintenanceAllowIps: Array.isArray(s.maintenanceAllowIps) ? s.maintenanceAllowIps.map((v) => str(v)) : [],
    baseDomain: str(s.baseDomain),
  };
}

function mapPlugin(r: Raw): PlatformPluginItem {
  const p = camelizeKeys<Raw>(r);
  return {
    id: str(p.id),
    slug: str(p.slug),
    name: str(p.name),
    category: str(p.category, 'General'),
    description: str(p.description),
    imageUrl: nullableStr(p.imageUrl),
    priceBdt: num(p.priceBdt),
    priceType: nullableStr(p.priceType),
    billingCycle: nullableStr(p.billingCycle),
    published: Boolean(p.published),
    installs: num(p.installs),
    createdAt: str(p.createdAt),
  };
}

/** A `platform_showcase_items` row of `kind=category`: the target and the highlights live in `attrs_json`. */
function mapShowcase(r: Raw): ProductShowcaseItem {
  const s = camelizeKeys<Raw>(r);
  const attrs = (s.attrsJson ?? {}) as Raw;
  const title = str(s.title);
  return {
    id: str(s.id),
    title,
    name: title,
    slug: str(s.slug),
    subtitle: '',
    description: str(s.body),
    bullets: Array.isArray(attrs.bullets) ? attrs.bullets.map((b) => str(b)) : [],
    target: str(attrs.target) === 'mobile' ? 'mobile' : 'website',
    category: 'category',
    status: s.published ? 'active' : 'inactive',
    featured: Boolean(s.published),
    sortOrder: num(s.sortOrder),
    imageCount: 0,
    images: [],
    thumbnailUrl: '',
    videoUrl: '',
    views: 0,
    createdAt: '',
  };
}

function showcaseBody(v: ShowcaseInput) {
  return {
    kind: 'category',
    title: v.name,
    sort_order: v.sort_order,
    published: v.status === 'active',
    attrs_json: {
      target: v.target,
      bullets: v.bullets.split('\n').map((b) => b.trim()).filter(Boolean),
    },
  };
}

function mapPoint(r: unknown) {
  const p = camelizeKeys<Raw>(r);
  return { month: str(p.month), label: str(p.label), revenue: num(p.revenue), payments: num(p.payments) };
}

/** Form values → the field names `/platform/packages` reads. */
function packageBody(input: Partial<AdminPackageInput>, create: boolean): Raw {
  const { is_active, preview_days, features_text, ...rest }: Raw & Partial<AdminPackageInput> = input;
  delete rest.assigned_user_id; // not read here, see assignPackage
  const features = features_text
    ?.split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (line.startsWith('-') ? { label: line.slice(1).trim(), included: false } : line.replace(/^\+\s*/, '')));
  // `preview` is not returned by the list, so an edit only sends a non-zero value.
  return { ...rest, isActive: is_active, features, ...(create || preview_days ? { preview: preview_days } : {}) };
}

/** `/platform/packages` ignores the custom-plan owner; the billing PATCH stores it. */
async function assignPackage(id: unknown, userId: number | null | undefined) {
  if (userId) await http.patch(`/v1/platform/admin-packages/${str(id)}`, { assigned_user_id: userId });
}

// ---------------------------------------------------------------- service

export const platformService = {
  // Dashboard ------------------------------------------------------------
  getDashboard: async (signal?: AbortSignal): Promise<PlatformDashboardStats> => {
    let raw: Raw;
    try {
      raw = await http.get<Raw>('/v1/platform/stats', undefined, signal);
    } catch {
      raw = await http.get<Raw>('/v1/dashboard/sadmin-data', undefined, signal);
    }
    const d = camelizeKeys<Raw>(raw);
    const top = Array.isArray(d.topTenants) ? (d.topTenants as Raw[]) : [];
    return {
      totalTenants: num(d.totalTenants ?? d.tenantsTotal),
      activeTenants: num(d.activeTenants ?? d.tenantsActive),
      trialTenants: num(d.trialTenants ?? 0),
      suspendedTenants: num(d.suspendedTenants ?? d.tenantsInactive),
      portalsTotal: num(d.portalsTotal ?? d.tenantsTotal),
      totalRevenue: num(d.totalRevenue ?? (num(d.platformRevenueAllCents) / 100)),
      monthRevenue: num(d.monthRevenue ?? (num(d.platformRevenueThisMonthCents) / 100)),
      lastMonthRevenue: num(d.lastMonthRevenue ?? (num(d.platformRevenueLastMonthCents) / 100)),
      growthPercentage: nullableNum(d.growthPercentage),
      openTickets: num(d.openTickets ?? 0),
      totalActiveEndUsers: num(d.totalActiveEndUsers ?? 0),
      chartData: Array.isArray(d.chartData)
        ? d.chartData.map(mapPoint)
        : Array.isArray(d.monthlyRevenue)
          ? (d.monthlyRevenue as Raw[]).map(mapPoint)
          : [],
      topTenants: top.map((t) => ({
        adminId: num(t.adminId),
        tenantId: nullableNum(t.tenantId),
        name: str(t.name),
        ownerName: str(t.ownerName),
        slug: nullableStr(t.slug),
        domain: nullableStr(t.domain),
        primaryColor: nullableStr(t.primaryColor),
        status: (str(t.status, 'active') as PlatformDashboardStats['topTenants'][number]['status']) || 'active',
        customers: num(t.customers),
        revenueBdt: num(t.revenueBdt),
      })),
      // recent contacts were camelized already — map from snake keys again is a no-op
      recentContacts: Array.isArray(d.recentContacts) ? (d.recentContacts as Raw[]).map(mapContact) : [],
      systemStatus: str(d.systemStatus, 'operational'),
      generatedAt: str(d.generatedAt, new Date().toISOString()),
    };
  },

  // Tenants --------------------------------------------------------------
  getTenants: (params?: ListParams & { status?: string }, signal?: AbortSignal) =>
    page<PlatformTenant, TenantListSummary>('/v1/platform/tenants', params, mapTenant, (raw) => {
      const s = (raw.summary ?? {}) as Raw;
      return { total: num(s.total), active: num(s.active), suspended: num(s.suspended) };
    }, signal),

  getTenantById: async (id: string, signal?: AbortSignal): Promise<{ tenant: PlatformTenantDetail; tickets: TenantTicket[] }> => {
    const raw = await http.get<Raw>(`/v1/platform/tenants/${id}`, undefined, signal);
    // Rust answers the tenant row itself, without a `tenant` / `tickets` wrapper.
    const tickets = Array.isArray(raw.tickets) ? (raw.tickets as Raw[]) : [];
    return {
      tenant: mapTenant((raw.tenant ?? raw) as Raw),
      tickets: tickets.map((t) => {
        const c = camelizeKeys<Raw>(t);
        return {
          id: str(c.id),
          subject: str(c.subject),
          category: str(c.category),
          priority: str(c.priority),
          status: str(c.status),
          createdAt: str(c.createdAt),
        };
      }),
    };
  },

  getTenantFormOptions: async (search?: string, signal?: AbortSignal): Promise<TenantFormOptions> => {
    const d = camelizeKeys<Raw>(await http.get<Raw>('/v1/platform/tenant-options', search ? { search } : undefined, signal));
    return {
      owners: (Array.isArray(d.owners) ? (d.owners as Raw[]) : []).map((o) => ({
        id: num(o.id),
        name: str(o.name),
        email: str(o.email),
        mobile: str(o.mobile),
        subscriptionStatus: str(o.subscriptionStatus),
      })),
      packages: (Array.isArray(d.packages) ? (d.packages as Raw[]) : []).map((p) => ({
        id: num(p.id),
        name: str(p.name),
        priceBdt: num(p.priceBdt),
        planType: str(p.planType, 'fixed'),
      })),
      baseDomain: str(d.baseDomain),
    };
  },

  createTenant: (payload: Record<string, unknown>) =>
    http.post<{ id: string; slug: string; portal_url: string }>('/v1/platform/tenants', payload),

  /** Rust PATCH takes `name` + `branding_json` (replaced whole); status has its own route. */
  updateTenant: async (id: string, payload: Record<string, unknown>) => {
    const url = `/v1/platform/tenants/${id}`;
    const current = await http.get<Raw>(url);
    const res = await http.patch<{ id: string; slug: string; portal_url: string }>(url, {
      name: payload.name,
      branding_json: {
        ...((current.branding_json ?? {}) as Raw),
        primary_color: payload.primary_color,
        secondary_color: payload.secondary_color,
      },
    });
    if (payload.status && payload.status !== current.status) await http.post(`${url}/status`, { status: payload.status });
    return res;
  },

  setTenantStatus: (id: string, status: 'active' | 'suspended') =>
    http.post(`/v1/platform/tenants/${id}/status`, { status }),

  deleteTenant: (id: string) => http.delete(`/v1/platform/tenants/${id}`),

  getTenantHealth: async (tenantId: string, signal?: AbortSignal): Promise<TenantHealth> => {
    const h = camelizeKeys<Raw>(await http.get<Raw>(`/v1/platform/tenants/${tenantId}/health`, undefined, signal));
    return {
      tenantId: str(h.tenantId),
      tenantName: str(h.tenantName),
      slug: str(h.slug),
      score: num(h.score),
      grade: (str(h.grade, 'watch') as TenantHealth['grade']) || 'watch',
      factors: (Array.isArray(h.factors) ? (h.factors as Raw[]) : []).map((f) => ({
        key: str(f.key),
        label: str(f.label),
        value: str(f.value),
        tone: (str(f.tone, 'warn') as TenantHealth['factors'][number]['tone']) || 'warn',
      })),
      lastCheckedAt: str(h.lastCheckedAt),
    };
  },

  // People ---------------------------------------------------------------
  getAdmins: (params?: ListParams & { role?: string; status?: string }, signal?: AbortSignal) =>
    page<PlatformAdminUser, AdminListSummary>('/v1/platform/admins', params, mapAdmin, (raw) => {
      const s = (raw.summary ?? {}) as Raw;
      return { total: num(s.total), active: num(s.active), superAdmins: num(s.super_admins), linked: num(s.linked) };
    }),

  impersonateAdmin: (id: string) => http.post<ImpersonationResult>(`/v1/platform/admins/${id}/impersonate`, {}),

  getAdminBilling: async (id: string, signal?: AbortSignal): Promise<AdminBilling> =>
    mapBilling(await http.get<Raw>(`/v1/platform/admins/${id}/billing`, undefined, signal)),

  updateAdminBilling: async (id: string, payload: { mode: 'fixed' | 'payg'; package_id?: number }): Promise<AdminBilling> =>
    mapBilling(await http.put<Raw>(`/v1/platform/admins/${id}/billing`, payload)),

  // Packages -------------------------------------------------------------
  getAdminPackages: async (signal?: AbortSignal): Promise<AdminPackagesPayload> => {
    const d = await http.get<Raw>('/v1/platform/packages', undefined, signal);
    const rawItems = Array.isArray(d.items) ? (d.items as Raw[]) : [];
    return {
      items: rawItems.map(mapPackage),
      total: num(d.total ?? rawItems.length),
      yearlyDiscountMonths: num(d.yearly_discount_months),
      yearlyDiscountPercent: num(d.yearly_discount_percent),
    };
  },
  createAdminPackage: async (payload: AdminPackageInput) => {
    const res = await http.post<Raw>('/v1/platform/packages', packageBody(payload, true));
    await assignPackage(res?.id, payload.assigned_user_id);
    return res;
  },
  updateAdminPackage: async (id: string, payload: Partial<AdminPackageInput>) => {
    const res = await http.put<Raw>(`/v1/platform/packages/${id}`, packageBody(payload, false));
    await assignPackage(id, payload.assigned_user_id);
    return res;
  },
  deleteAdminPackage: (id: string) => http.delete(`/v1/platform/packages/${id}`),
  savePricingSettings: (payload: { yearly_discount_months: number; yearly_discount_percent: number }) =>
    http.post('/v1/platform/pricing-settings', payload),

  // Plugins --------------------------------------------------------------
  getPluginsCatalog: (params?: ListParams & { category?: string; status?: string }, signal?: AbortSignal) =>
    page<PlatformPluginItem, { summary: PluginSummary; categories: string[] }>(
      '/v1/platform/plugins',
      params,
      mapPlugin,
      (raw) => {
        const s = (raw.summary ?? {}) as Raw;
        return {
          summary: { total: num(s.total), published: num(s.published), installs: num(s.installs) },
          categories: Array.isArray(raw.categories) ? raw.categories.map((c) => str(c)) : [],
        };
      },
      signal,
    ),
  createPlugin: (payload: PluginInput) => http.post<Raw>('/v1/platform/plugins', payload),
  updatePlugin: (id: string, payload: Partial<PluginInput>) => http.put<Raw>(`/v1/platform/plugins/${id}`, payload),
  setPluginStatus: (id: string, status: 0 | 1) => http.put(`/v1/platform/plugins/${id}/status`, { status }),
  deletePlugin: (id: string) => http.delete(`/v1/platform/plugins/${id}`),

  // Showcase ---------------------------------------------------------------
  getShowcaseSections: async (signal?: AbortSignal): Promise<{ items: ProductShowcaseItem[]; total: number }> => {
    // `kind=category` only: the same table also holds testimonials and integrations.
    const d = await http.get<Raw[]>('/v1/platform/showcase', { kind: 'category' }, signal);
    const items = (Array.isArray(d) ? d : []).map(mapShowcase);
    return { items, total: items.length };
  },

  createShowcase: (payload: ShowcaseInput) => http.post<Raw>('/v1/platform/showcase', showcaseBody(payload)),
  updateShowcase: (id: string, payload: ShowcaseInput) => http.put<Raw>(`/v1/platform/showcase/${id}`, showcaseBody(payload)),
  deleteShowcase: (id: string) => http.delete(`/v1/platform/showcase/${id}`),

  // Leads ----------------------------------------------------------------
  getLeads: (params?: ListParams & { status?: string }, signal?: AbortSignal) =>
    page<PlatformContact, ContactSummary>('/v1/platform/contacts', params, mapContact, (raw) => {
      const s = (raw.summary ?? {}) as Raw;
      return {
        total: num(s.total),
        new: num(s.new),
        contacted: num(s.contacted),
        qualified: num(s.qualified),
        won: num(s.won),
        lost: num(s.lost),
      };
    }),
  updateLeadStatus: (id: string, status: PlatformContact['status']) =>
    http.patch(`/v1/platform/contacts/${id}/status`, { status }),

  // Revenue / usage -------------------------------------------------------
  getPlatformRevenue: async (signal?: AbortSignal): Promise<PlatformRevenue> => {
    const d = camelizeKeys<Raw>(await http.get<Raw>('/v1/platform/revenue', undefined, signal));
    return {
      totalRevenue: num(d.totalRevenue),
      monthRevenue: num(d.monthRevenue),
      lastMonthRevenue: num(d.lastMonthRevenue),
      growthPercentage: nullableNum(d.growthPercentage),
      activeAdmins: num(d.activeAdmins),
      mrrBdt: num(d.mrrBdt),
      arrBdt: num(d.arrBdt),
      activeTenants: num(d.activeTenants),
      trialTenants: num(d.trialTenants),
      suspendedTenants: num(d.suspendedTenants),
      averageRevenuePerTenant: num(d.averageRevenuePerTenant),
      chartData: Array.isArray(d.chartData) ? d.chartData.map(mapPoint) : [],
      methodBreakdown: (Array.isArray(d.methodBreakdown) ? (d.methodBreakdown as Raw[]) : []).map((m) => ({
        method: str(m.method, 'Other'),
        amountBdt: num(m.amountBdt),
        percentage: num(m.percentage),
      })),
      methodWindowMonths: num(d.methodWindowMonths, 12),
      tierBreakdown: (Array.isArray(d.tierBreakdown) ? (d.tierBreakdown as Raw[]) : []).map((t) => ({
        plan: str(t.plan),
        planType: nullableStr(t.planType),
        tenants: num(t.tenants),
        mrrBdt: num(t.mrrBdt),
      })),
    };
  },

  getMetering: (params?: ListParams, signal?: AbortSignal) =>
    page<MeteringRow, MeteringSummary>(
      '/v1/platform/metering',
      params,
      (r) => {
        const m = camelizeKeys<Raw>(r);
        return {
          adminId: str(m.adminId),
          tenantId: nullableStr(m.tenantId),
          tenantSlug: nullableStr(m.tenantSlug),
          domain: nullableStr(m.domain),
          name: str(m.name),
          customers: num(m.customers),
          resellers: num(m.resellers),
          routers: num(m.routers),
          smsSent: num(m.smsSent),
          paymentsCount: num(m.paymentsCount),
          paymentsAmountBdt: num(m.paymentsAmountBdt),
          period: str(m.period),
        };
      },
      (raw) => {
        const s = camelizeKeys<Raw>(raw.summary ?? {});
        return {
          tenants: num(s.tenants),
          customers: num(s.customers),
          routers: num(s.routers),
          smsSent: num(s.smsSent),
          period: str(s.period),
        };
      },
      signal,
    ),

  getSla: (params?: ListParams, signal?: AbortSignal) =>
    page<SlaRow, { metric: string }>(
      '/v1/platform/sla',
      params,
      (r) => {
        const s = camelizeKeys<Raw>(r);
        return {
          adminId: str(s.adminId),
          tenantId: nullableStr(s.tenantId),
          tenantSlug: nullableStr(s.tenantSlug),
          name: str(s.name),
          routersTotal: num(s.routersTotal),
          routersActive: num(s.routersActive),
          routerAvailabilityPct: nullableNum(s.routerAvailabilityPct),
          openTickets: num(s.openTickets),
          severity: (str(s.severity, 'ok') as SlaRow['severity']) || 'ok',
          targetPct: num(s.targetPct),
        };
      },
      (raw) => ({ metric: str(raw.metric) }),
      signal,
    ),

  // Help desk ------------------------------------------------------------
  getSupportTickets: (params?: ListParams & { status?: string; priority?: string }, signal?: AbortSignal) =>
    page<SupportTicketRow, SupportTicketSummary>('/v1/platform/support-tickets', params, mapTicketRow, (raw) => {
      const s = (raw.summary ?? {}) as Raw;
      return {
        total: num(s.total),
        opened: num(s.opened),
        processing: num(s.processing),
        closed: num(s.closed),
        high: num(s.high),
      };
    }, signal),
  getSupportTicketDetail: async (id: string, signal?: AbortSignal): Promise<SupportTicketDetail> =>
    mapTicketDetail(await http.get<Raw>(`/v1/platform/support-tickets/${id}`, undefined, signal)),
  replySupportTicket: async (id: string, body: string, status?: SupportTicketRow['status']): Promise<SupportTicketDetail> =>
    mapTicketDetail(await http.post<Raw>(`/v1/platform/support-tickets/${id}/reply`, status ? { body, status } : { body })),
  setSupportTicketStatus: (id: string, status: SupportTicketRow['status']) =>
    http.patch(`/v1/platform/support-tickets/${id}/status`, { status }),

  // Settings / maintenance -----------------------------------------------
  getSoftwareSettings: async (signal?: AbortSignal): Promise<PlatformSoftwareSettings> =>
    mapSettings(await http.get<Raw>('/v1/platform/settings', undefined, signal)),
  updateSoftwareSettings: async (values: Record<string, unknown>): Promise<PlatformSoftwareSettings> =>
    mapSettings(await http.post<Raw>('/v1/platform/settings', values)),

  getRecycleBin: async (entity?: string) => {
    return await http.get<unknown>('/v1/platform/recycle-bin', entity ? { entity } : undefined);
  },

  restoreRecycleBinItem: async (id: string) => {
    return await http.post(`/v1/platform/recycle-bin/${id}/restore`);
  },

  purgeRecycleBinItem: async (id: string) => {
    return await http.delete(`/v1/platform/recycle-bin/${id}`);
  },

  /**
   * Read-only listing of the backend upload directory. There is no upload or
   * delete endpoint by design.
   */
  getFileManager: async (path = '', signal?: AbortSignal) => {
    const d = await http.get<Raw>('/v1/platform/file-manager', { path: path || undefined }, signal);
    const items = (Array.isArray(d.items) ? (d.items as Raw[]) : []).map((r): PlatformFileItem => {
      const f = camelizeKeys<Raw>(r);
      return {
        id: str(f.id),
        name: str(f.name),
        path: str(f.path),
        type: str(f.type) === 'folder' ? 'folder' : 'file',
        size: f.size === null || f.size === undefined ? null : num(f.size),
        ext: f.ext ? str(f.ext) : undefined,
        modifiedAt: str(f.modifiedAt),
      };
    });
    return { root: str(d.root), currentPath: str(d.current_path), items, total: num(d.total, items.length) };
  },

  /**
   * Application logs read from the backend's own log files, plus live Redis
   * stats when the cache handler is Redis (zeros otherwise).
   */
  getPlatformLogs: async (level?: string, signal?: AbortSignal): Promise<PlatformLogsPayload> => {
    const d = await http.get<Raw>(
      '/v1/platform/redis-logs',
      { level: level && level !== 'all' ? level : undefined },
      signal,
    );
    const stats = camelizeKeys<Raw>(d.stats ?? {});
    return {
      logs: (Array.isArray(d.logs) ? (d.logs as Raw[]) : []).map((l) => ({
        id: str(l.id),
        timestamp: str(l.timestamp),
        level: (str(l.level, 'info') as PlatformLogsPayload['logs'][number]['level']) || 'info',
        channel: (str(l.channel, 'system') as PlatformLogsPayload['logs'][number]['channel']) || 'system',
        message: str(l.message),
      })),
      stats: {
        redisMemoryMb: num(stats.redisMemoryMb),
        redisKeysTotal: num(stats.redisKeysTotal),
        uptimeDays: num(stats.uptimeDays),
      },
    };
  },
};
