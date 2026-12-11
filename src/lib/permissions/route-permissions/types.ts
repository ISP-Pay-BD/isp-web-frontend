import type { PermissionCode } from '../codes.generated';

/** One code, any of several codes, or `null` for "any signed-in user of this portal" (say why in a comment). */
export type RouteRule = PermissionCode | readonly PermissionCode[] | null;

/** Key: the page's route as in `app/`, dynamic segments kept: `/admin/customers/[id]`. */
export type RouteRules = Record<string, RouteRule>;
