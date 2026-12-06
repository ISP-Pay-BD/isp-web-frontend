import { str } from '@/lib/api/case';
import type { EmailLocale, EmailTemplate, EmailTemplateCode } from '../types';

export interface EmailTemplateSpec {
  code: EmailTemplateCode;
  /** `{{name}}` tokens the backend fills in when it sends this email. */
  placeholders: string[];
}

/** The six templates of the PHP Email Settings tab, in its order. */
export const EMAIL_TEMPLATE_SPECS: EmailTemplateSpec[] = [
  { code: 'subscription-will-expire', placeholders: ['date'] },
  { code: 'subscription-expired', placeholders: [] },
  { code: 'reset-password-request', placeholders: ['code', 'reset_link'] },
  { code: 'password-reset-success', placeholders: [] },
  { code: 'ticket-answered', placeholders: ['id'] },
  { code: 'ticket-open-closed', placeholders: ['id', 'status'] },
];

export function toEmailTemplate(raw: unknown): EmailTemplate {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: str(r.id),
    tenantId: r.tenant_id === null || r.tenant_id === undefined || r.tenant_id === '' ? null : str(r.tenant_id),
    code: str(r.code),
    locale: str(r.locale),
    subject: str(r.subject),
    body: str(r.body),
    status: str(r.status),
  };
}

/** The tenant's own row for `code`/`locale`, else the platform default, else null. */
export function pickTemplate(list: EmailTemplate[], code: string, locale: EmailLocale): EmailTemplate | null {
  const matches = list.filter((t) => t.code === code && t.locale === locale);
  return matches.find((t) => t.tenantId !== null) ?? matches[0] ?? null;
}

/** `{{tokens}}` used in a text that this template does not support. */
export function unknownPlaceholders(text: string, allowed: string[]): string[] {
  const used = [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]);
  return [...new Set(used.filter((name) => !allowed.includes(name)))];
}
