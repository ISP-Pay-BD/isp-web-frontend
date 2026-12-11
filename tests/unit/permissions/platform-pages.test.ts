import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { platformRoutes } from '@/lib/permissions/route-permissions/platform';

const root = process.cwd();
const files = (dir: string) =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' }).map((f) => f.replace(/\\/g, '/'));

describe('platform portal permissions', () => {
  it('declares every page', () => {
    const pages = files('src/app/(portal)/platform')
      .filter((f) => /(^|\/)page\.tsx$/.test(f))
      .map((f) => `/platform/${f}`.replace(/\/page\.tsx$/, ''));
    expect(pages.filter((p) => !(p in platformRoutes))).toEqual([]);
  });

  it('only asks for Platform.* codes', () => {
    const codes = Object.values(platformRoutes).flat();
    expect(codes.filter((c) => !c?.startsWith('Platform.'))).toEqual([]);
  });

  it('never decides access from the signed-in user role', () => {
    const offenders = files('src/features/platform')
      .filter((f) => /\.tsx?$/.test(f))
      .filter((f) => /user\??\.role\b/.test(readFileSync(join(root, 'src/features/platform', f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
