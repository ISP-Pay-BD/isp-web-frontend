import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, PageMeta, PageResult } from './types';
import { onCustomDomain } from './portal-host';

export const API_BASE_URL = onCustomDomain()
  ? `${window.location.origin}/api`
  : process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}/api`
    : 'http://localhost:8080/api';

const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'app', 'admin', 'platform']);

/**
 * Extracts the tenant slug from the browser hostname when visiting a tenant
 * subdomain (e.g. `alpha.isppaybd.com` -> `"alpha"`, `alpha.localhost` -> `"alpha"`).
 * Returns `null` on apex domains (`isppaybd.com`, `localhost`, IPs).
 */
export function getTenantSlugFromHost(): string | null {
  if (typeof window === 'undefined' || onCustomDomain()) return null;
  const host = window.location.hostname.toLowerCase();
  if (!host || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;

  const parts = host.split('.');
  if (parts.length === 2 && parts[1] === 'localhost') {
    return RESERVED_SUBDOMAINS.has(parts[0]) ? null : parts[0];
  }
  if (parts.length >= 3) {
    return RESERVED_SUBDOMAINS.has(parts[0]) ? null : parts[0];
  }
  return null;
}

const AUTH_STORAGE_KEY = 'isp-auth-storage';
const REFRESH_STORAGE_KEY = 'isp_refresh_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/** Bare client for the refresh call — no interceptors, so no 401 loop. */
export const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

/**
 * Normalised API failure. `message` is the backend's human message
 * (`error.message` / `message`), never axios' generic "Request failed…".
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[] | string>;

  constructor(message: string, status: number, code = 'REQUEST_FAILED', details?: Record<string, string[] | string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** True for network failures, timeouts and 5xx — the only errors worth retrying. */
  get isTransient(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

type ErrorBody = {
  code?: unknown;
  message?: unknown;
  error?: { code?: unknown; message?: unknown; details?: unknown } | string | null;
  messages?: unknown;
};

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 0;
    const body = (error.response?.data ?? {}) as ErrorBody;
    const err = typeof body.error === 'object' && body.error !== null ? body.error : undefined;
    const fromBody =
      (typeof err?.message === 'string' && err.message) ||
      (typeof body.error === 'string' && body.error) ||
      (typeof body.message === 'string' && body.message) ||
      '';
    const fallback =
      status === 0
        ? 'Cannot reach the server. Check your connection and try again.'
        : status === 403
          ? 'You do not have permission to do this.'
          : status === 404
            ? 'The requested record was not found.'
            : status >= 500
              ? 'The server had a problem. Please try again.'
              : 'Request failed.';
    const details =
      err?.details && typeof err.details === 'object'
        ? (err.details as Record<string, string[] | string>)
        : body.messages && typeof body.messages === 'object'
          ? (body.messages as Record<string, string[] | string>)
          : undefined;
    const code = [err?.code, body.code].find((c): c is string => typeof c === 'string') ?? 'REQUEST_FAILED';
    return new ApiError(fromBody || fallback, status, code, details);
  }
  if (error instanceof Error) return new ApiError(error.message, 0);
  return new ApiError('Unexpected error', 0);
}

/** In-memory access token (never persisted to localStorage — FS-1). */
let memoryAccessToken: string | null = null;
export function setMemoryAccessToken(token: string | null): void {
  memoryAccessToken = token;
}
export function getMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

/** Session-expiry hook, wired by the auth store (avoids an import cycle). */
let onSessionExpired: (() => void) | null = null;
let onTokenRefreshed: ((token: string) => void) | null = null;
let isAuthenticatedCheck: (() => boolean) | null = null;
export function registerAuthHandlers(handlers: {
  onSessionExpired: () => void;
  onTokenRefreshed: (token: string) => void;
  isAuthenticated?: () => boolean;
}) {
  onSessionExpired = handlers.onSessionExpired;
  onTokenRefreshed = handlers.onTokenRefreshed;
  isAuthenticatedCheck = handlers.isAuthenticated ?? null;
}

/** `403 PERMISSION_DENIED` hook, wired by the access store (avoids an import cycle). */
let onPermissionDenied: (() => void) | null = null;
export function registerPermissionDeniedHandler(handler: () => void) {
  onPermissionDenied = handler;
}

let refreshPromise: Promise<string> | null = null;

function refreshAccessTokenSingleFlight(): Promise<string> {
  refreshPromise ??= refreshAccessToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

/**
 * L1-10: a refresh that failed because of rate limiting (429), a server error
 * (5xx) or the network says nothing about the session — the refresh cookie may
 * still be valid. Only a real rejection (401/403/400 or a missing token) should
 * end the session.
 */
export function isTransientRefreshFailure(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const status = err.response?.status;
  if (status === undefined) return true;
  return status === 429 || status >= 500;
}

/**
 * Ensures an in-memory access token exists, calling the single-flight refresh
 * endpoint at most once if no token is currently in memory.
 */
export async function ensureAccessToken(): Promise<string> {
  const existing = getMemoryAccessToken();
  if (existing) return existing;
  return refreshAccessTokenSingleFlight();
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken =
    typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function'
      ? window.localStorage.getItem(REFRESH_STORAGE_KEY)
      : null;

  // POST /api/v1/auth/refresh (uses HttpOnly isp_refresh cookie, or legacy refresh_token if present)
  const res = await refreshClient.post<ApiResponse<{ access_token: string; refresh_token?: string }>>(
    '/v1/auth/refresh',
    refreshToken ? { refresh_token: refreshToken } : {},
  );
  const accessToken = res.data?.data?.access_token;
  if (!accessToken) throw new ApiError('Session expired', 401, 'UNAUTHORIZED');
  if (typeof window !== 'undefined' && typeof window.localStorage?.removeItem === 'function') {
    window.localStorage.removeItem(REFRESH_STORAGE_KEY);
  }
  setMemoryAccessToken(accessToken);
  onTokenRefreshed?.(accessToken);
  return accessToken;
}

const PUBLIC_AUTH_URL_RE =
  /\/(?:v1\/)?auth\/(login|refresh|logout|forgot-password|reset-password|register|otp\/verify|2fa\/verify|verify-otp|verify-2fa|tenants|tenant-picker|select-tenant|debug-accounts)(\?|$)/;

function isPublicRequest(config: InternalAxiosRequestConfig): boolean {
  if (config.withCredentials === false) return true;
  const url = config.url ?? '';
  return (
    PUBLIC_AUTH_URL_RE.test(url) ||
    url.includes('/v1/public/') ||
    /(^|\/)(v1\/)?common\//.test(url)
  );
}

// Request Interceptor: Ensure Access Token (for protected routes), Attach Token & Subdomain Tenant Slug
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = getMemoryAccessToken();
    const hasPersistedSession = isAuthenticatedCheck ? isAuthenticatedCheck() : true;
    if (!token && hasPersistedSession && !isPublicRequest(config)) {
      try {
        token = await ensureAccessToken();
      } catch (err) {
        if (isTransientRefreshFailure(err)) return Promise.reject(toApiError(err));
        onSessionExpired?.();
        return Promise.reject(new ApiError('Your session has expired. Please sign in again.', 401, 'UNAUTHORIZED'));
      }
    }
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const hostSlug = getTenantSlugFromHost();
    if (hostSlug && config.headers && !config.headers['X-Tenant-Slug']) {
      config.headers['X-Tenant-Slug'] = hostSlug;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptor: transparent token refresh on 401, normalised errors otherwise
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const hadToken = Boolean(originalRequest?.headers?.Authorization);
    const hasMemoryToken = Boolean(getMemoryAccessToken());
    const isAuthEndpoint = PUBLIC_AUTH_URL_RE.test(originalRequest?.url ?? '');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      (hadToken || !hasMemoryToken) &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      try {
        const token = await refreshAccessTokenSingleFlight();
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return apiClient(originalRequest);
      } catch (err) {
        if (isTransientRefreshFailure(err)) return Promise.reject(toApiError(err));
        onSessionExpired?.();
        return Promise.reject(new ApiError('Your session has expired. Please sign in again.', 401, 'UNAUTHORIZED'));
      }
    }

    // A blob download carries its JSON error body as a Blob.
    if (error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        /* not JSON: keep the generic message */
      }
    }
    const apiError = toApiError(error);
    if (apiError.status === 403 && apiError.code === 'PERMISSION_DENIED') onPermissionDenied?.();
    return Promise.reject(apiError);
  },
);

function unwrap<T>(body: unknown): T {
  const b = body as ApiResponse<T> | undefined;
  return (b && typeof b === 'object' && 'data' in b && b.data !== undefined ? b.data : body) as T;
}

/**
 * Normalise every list envelope the backend uses into `{ items, meta }`:
 * - `data: [...]` + top-level `meta` / `pagination`
 * - `data: { items | rows | data | <key>: [...], total, page, per_page }`
 */
function toPage<T>(body: unknown, listKey?: string): PageResult<T> {
  const root = (body ?? {}) as Record<string, unknown>;
  const data = (root.data ?? root) as unknown;
  let items: unknown[] = [];
  let inner: Record<string, unknown> = {};

  if (Array.isArray(data)) {
    items = data;
  } else if (data && typeof data === 'object') {
    inner = data as Record<string, unknown>;
    const candidate =
      (listKey ? inner[listKey] : undefined) ?? inner.items ?? inner.rows ?? inner.data ?? inner.list ?? inner.records;
    if (Array.isArray(candidate)) items = candidate;
  }

  const metaSrc = (root.meta ?? root.pagination ?? inner.meta ?? inner.pagination ?? inner) as Record<string, unknown>;
  const num = (v: unknown, d: number) => (v === undefined || v === null || v === '' || isNaN(Number(v)) ? d : Number(v));
  const perPage = num(metaSrc.per_page ?? metaSrc.perPage ?? metaSrc.limit, items.length || 20);
  const total = num(metaSrc.total ?? metaSrc.total_found ?? metaSrc.totalItems ?? metaSrc.count, items.length);
  const meta: PageMeta = {
    total,
    page: num(metaSrc.page ?? metaSrc.current_page ?? metaSrc.currentPage, 1),
    perPage,
    totalPages: num(metaSrc.total_pages ?? metaSrc.totalPages ?? metaSrc.last_page, Math.max(1, Math.ceil(total / Math.max(1, perPage)))),
  };
  return { items: items as T[], meta, raw: inner };
}

/**
 * Universal API Client wrappers. All failures reject with `ApiError`.
 */
export const http = {
  get: async <T>(url: string, params?: Record<string, unknown>, signal?: AbortSignal): Promise<T> => {
    const res = await apiClient.get<ApiResponse<T>>(url, { params, signal });
    return unwrap<T>(res.data);
  },

  /**
   * Paginated GET. Keeps the backend `meta`/`pagination` that `get` drops.
   * `listKey` picks the array when the payload nests it (e.g. `{ pools: [...] }`).
   */
  getPage: async <T>(
    url: string,
    params?: Record<string, unknown>,
    options?: { listKey?: string; signal?: AbortSignal },
  ): Promise<PageResult<T>> => {
    const res = await apiClient.get(url, { params, signal: options?.signal });
    return toPage<T>(res.data, options?.listKey);
  },

  post: async <T>(url: string, body?: unknown, params?: Record<string, unknown>): Promise<T> => {
    const res = await apiClient.post<ApiResponse<T>>(url, body, { params });
    return unwrap<T>(res.data);
  },

  put: async <T>(url: string, body?: unknown, params?: Record<string, unknown>): Promise<T> => {
    const res = await apiClient.put<ApiResponse<T>>(url, body, { params });
    return unwrap<T>(res.data);
  },

  patch: async <T>(url: string, body?: unknown, params?: Record<string, unknown>): Promise<T> => {
    const res = await apiClient.patch<ApiResponse<T>>(url, body, { params });
    return unwrap<T>(res.data);
  },

  delete: async <T>(url: string, params?: Record<string, unknown>, body?: unknown): Promise<T> => {
    const res = await apiClient.delete<ApiResponse<T>>(url, { params, data: body });
    return unwrap<T>(res.data);
  },

  upload: async <T>(url: string, formData: FormData, onProgress?: (percent: number) => void): Promise<T> => {
    const res = await apiClient.post<ApiResponse<T>>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });
    return unwrap<T>(res.data);
  },

  /** Binary download (excel/pdf exports). Returns the blob + server filename. */
  download: async (url: string, params?: Record<string, unknown>): Promise<{ blob: Blob; filename: string | null }> => {
    const res = await apiClient.get<Blob>(url, { params, responseType: 'blob' });
    const disposition = String(res.headers['content-disposition'] ?? '');
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    return { blob: res.data, filename: match ? decodeURIComponent(match[1]) : null };
  },
};

/** Trigger a browser save for a blob returned by `http.download`. */
export function saveBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
