import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { adminRoutes } from '@/lib/permissions/route-permissions/admin';

const root = process.cwd();
const files = (dir: string) =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).map((f) => f.replace(/\\/g, '/'));

const FOLDERS = [
  'engines', 'fix-wifi-runs', 'fraud', 'guest-wifi', 'hierarchy', 'hotspot', 'hr', 'inventory',
  'invoices', 'ip-pools', 'ipam', 'jobs', 'leads', 'movie-servers', 'my-review',
];
const FEATURES = [
  'engines', 'guest-experience', 'guest-payments', 'guest-reports', 'guest-wifi', 'hierarchy',
  'hotspot', 'hr', 'inventory', 'ip-pools', 'movie-servers', 'my-review', 'support-assist',
];

describe('admin operations pages permissions', () => {
  it('declares every page', () => {
    const missing = FOLDERS.flatMap((folder) =>
      files(`src/app/(portal)/admin/${folder}`)
        .filter((f) => /(^|\/)page\.tsx$/.test(f))
        .map((f) => `/admin/${folder}/${f}`.replace(/\/page\.tsx$/, '')),
    ).filter((page) => !(page in adminRoutes));
    expect(missing).toEqual([]);
  });

  it('never decides access from the signed-in user role', () => {
    const offenders = FEATURES.flatMap((feature) =>
      files(`src/features/admin/${feature}`)
        .filter((f) => /\.tsx?$/.test(f))
        .map((f) => `src/features/admin/${feature}/${f}`),
    ).filter((f) => /user\??\.role\b|\brole [!=]== '/.test(readFileSync(join(root, f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('network control writes', () => {
  // The API asks NetworkControl.Edit for create, update and delete alike.
  it('never gates a button on Create or Delete', () => {
    const dir = join(process.cwd(), 'src/features/admin/network-control');
    const offenders = readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f))
      .filter((f) => /NetworkControl\.(Create|Delete)/.test(readFileSync(join(dir, f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
