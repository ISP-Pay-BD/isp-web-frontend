import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { adminRoutes } from '@/lib/permissions/route-permissions/admin';

const FOLDERS = [
  'accounting', 'acs', 'addons', 'ai-chat', 'announcements', 'areas', 'audit-logs', 'backup',
  'bandwidth', 'billing', 'branding', 'collections', 'compliance', 'contracts', 'corporate',
  'customer-payments', 'customers', 'dashboard', 'dealers', 'developers',
];

describe('admin accounting to developers pages', () => {
  it('declares every page', () => {
    const missing = FOLDERS.flatMap((folder) =>
      readdirSync(join(process.cwd(), 'src/app/(portal)/admin', folder), { recursive: true, encoding: 'utf8' })
        .map((f) => f.replace(/\\/g, '/'))
        .filter((f) => /(^|\/)page\.tsx$/.test(f))
        .map((f) => `/admin/${folder}/${f}`.replace(/\/page\.tsx$/, '')),
    ).filter((page) => !(page in adminRoutes));
    expect(missing).toEqual([]);
  });
});
