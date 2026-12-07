import { test, type BrowserContext, type Page } from '@playwright/test';

/**
 * E2E passwords come from the environment only (never commit them):
 * E2E_ADMIN_PASSWORD, E2E_CUSTOMER_PASSWORD, E2E_SUPER_ADMIN_PASSWORD, E2E_EMPLOYEE_PASSWORD.
 * A spec that logs in as a role whose password is unset is skipped.
 */
function envPassword(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() ? v : undefined;
}

export interface TestUserSession {
  id: string;
  name: string;
  email: string;
  password?: string;
  /** Env var that holds `password` (named in the skip message). */
  passwordEnv: string;
  role: 'admin' | 'user' | 'super_admin' | 'employee' | 'resellerAdmin';
  status: 'active' | 'inactive';
  tenantId: string;
}

export const ADMIN_SESSION: TestUserSession = {
  id: '1001',
  name: 'Alpha Owner',
  email: 'owner@example.com',
  password: envPassword('E2E_ADMIN_PASSWORD'),
  passwordEnv: 'E2E_ADMIN_PASSWORD',
  role: 'admin',
  status: 'active',
  tenantId: '1',
};

export const CUSTOMER_SESSION: TestUserSession = {
  id: '1005',
  name: 'Alpha User',
  email: 'user@alpha.example',
  password: envPassword('E2E_CUSTOMER_PASSWORD'),
  passwordEnv: 'E2E_CUSTOMER_PASSWORD',
  role: 'user',
  status: 'active',
  tenantId: '1',
};

export const PLATFORM_SESSION: TestUserSession = {
  id: '4001',
  name: 'Super Admin',
  email: 'root@isppaybd.local',
  password: envPassword('E2E_SUPER_ADMIN_PASSWORD'),
  passwordEnv: 'E2E_SUPER_ADMIN_PASSWORD',
  role: 'super_admin',
  status: 'active',
  tenantId: '4',
};

export const EMPLOYEE_SESSION: TestUserSession = {
  id: '1004',
  name: 'Alpha Emp',
  email: 'emp@alpha.example',
  password: envPassword('E2E_EMPLOYEE_PASSWORD'),
  passwordEnv: 'E2E_EMPLOYEE_PASSWORD',
  role: 'employee',
  status: 'active',
  tenantId: '1',
};

const tokenCache = new Map<string, string>();

/** Backend the E2E logs in against. A real login is required: there is no synthetic-token fallback. */
const E2E_API_URL = (process.env.E2E_API_URL || 'http://localhost:8080').replace(/\/$/, '');

async function getRealToken(email: string, password: string): Promise<string> {
  const cached = tokenCache.get(email);
  if (cached) return cached;
  let res: Response;
  try {
    res = await fetch(`${E2E_API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: email, password }),
    });
  } catch (e) {
    throw new Error(`E2E login for ${email} could not reach ${E2E_API_URL}: ${String(e)}`);
  }
  const d = await res.json().catch(() => null);
  const token: unknown = d?.data?.access_token;
  if (!res.ok || typeof token !== 'string' || !token) {
    throw new Error(`E2E login for ${email} failed against ${E2E_API_URL} (HTTP ${res.status})`);
  }
  tokenCache.set(email, token);
  return token;
}

export async function loginAs(context: BrowserContext, page: Page, session: TestUserSession) {
  test.skip(!session.password, `${session.passwordEnv} is not set — skipping the ${session.role} login`);
  // 1. Get real JWT access token from backend
  const realToken = await getRealToken(session.email, session.password ?? '');

  // 2. Set the server-side proxy cookie
  const cookiePayload = {
    userId: session.id,
    role: session.role,
    status: session.status,
  };

  await context.addCookies([
    {
      name: 'isp-auth-mock',
      value: encodeURIComponent(JSON.stringify(cookiePayload)),
      domain: '127.0.0.1',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
    {
      name: 'isp-auth-mock',
      value: encodeURIComponent(JSON.stringify(cookiePayload)),
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ]);

  // 3. Set client-side Zustand store in localStorage before DOM loads
  await page.addInitScript((arg) => {
    const authState = {
      state: {
        user: {
          id: arg.session.id,
          name: arg.session.name,
          email: arg.session.email,
          phone: '+8801700000000',
          role: arg.session.role,
          status: arg.session.status,
          tenantId: arg.session.tenantId,
          organizationName: 'Alpha Broadband Network',
          permissions: {
            '*': ['*'],
            customers: ['read', 'write', 'delete'],
            billing: ['read', 'write'],
            network: ['read', 'write'],
            shop: ['read', 'write'],
            push: ['read', 'write'],
          },
        },
        token: arg.token,
        isAuthenticated: true,
      },
      version: 0,
    };
    window.localStorage.setItem('isp-auth-storage', JSON.stringify(authState));
    window.localStorage.setItem('isp_locale', 'en');
  }, { session, token: realToken });
}

export async function clearAuth(context: BrowserContext, page: Page) {
  await context.clearCookies();
  await page.addInitScript(() => {
    window.localStorage.removeItem('isp-auth-storage');
  });
}
