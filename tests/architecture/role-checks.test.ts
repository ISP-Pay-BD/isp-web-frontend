import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Permission v2: what a user may see or do comes from permissions (`can()` / `<Can>` / route-permissions), never
 * from the role. Zero role checks decide permission. The ones listed here pick a portal, read the sign-in type, or
 * read the `role` field of a record on screen. A count must match exactly, so a removed check takes its entry with
 * it. Do not add one for permission; use a code.
 */
const NOT_AUTHORIZATION: Record<string, number> = {
  // portal selection: which portal tree this login type renders
  'app/(portal)/admin/layout.tsx': 1,
  'app/(portal)/customer/layout.tsx': 1,
  'app/(portal)/employee/layout.tsx': 1,
  'app/(portal)/platform/layout.tsx': 1,
  'features/shared/permission/components/AuthGuard.tsx': 3,
  'lib/auth/route-access.ts': 1,
  // sign-in type: wording of the expiry banner
  'features/shared/permission/components/ExpiredBanner.tsx': 1,
  // sign-in type: whose tenant id scopes the URL
  'lib/api/auth-utils.ts': 3,
  // data: the role of a chat message, listed account or hierarchy node
  'features/admin/ai-chat/pages/AiChatPage.tsx': 1,
  'features/admin/isp-ops/pages/PackageProfitPage.tsx': 1,
  'features/admin/support/hooks/use-support.ts': 1,
  'features/admin/whatsapp/types.ts': 2,
  'features/platform/admins/pages/AdminsListPage.tsx': 4,
  'features/shared/hierarchy/components/HierarchyGraph.tsx': 2,
  'lib/api/services/platform.service.ts': 1,
};

const ROLE = '(?:admin|resellerAdmin|employee|super_admin|user)';
const CHECK = new RegExp(
  [
    `\\w*[Rr]ole\\)?\\s*[!=]==?\\s*['"]${ROLE}['"]`,
    `['"]${ROLE}['"]\\s*[!=]==?\\s*[\\w.?]*[Rr]ole\\b`,
    '\\broles:\\s*\\[',
    '\\ballowedRoles=\\{\\[',
    '\\.includes\\([\\w.?]*\\.role\\)',
  ].join('|'),
  'g',
);

const src = join(process.cwd(), 'src');

describe('architecture / no role-based permissions', () => {
  it('has no role check outside the justified list', () => {
    const found: Record<string, number> = {};
    for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(file)) continue;
      const count = readFileSync(join(src, file), 'utf8').match(CHECK)?.length ?? 0;
      if (count) found[file.replace(/\\/g, '/')] = count;
    }
    expect(found).toEqual(NOT_AUTHORIZATION);
  });
});
