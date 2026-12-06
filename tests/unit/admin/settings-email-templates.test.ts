import { describe, expect, it } from 'vitest';
import {
  EMAIL_TEMPLATE_SPECS,
  pickTemplate,
  toEmailTemplate,
  unknownPlaceholders,
} from '@/features/admin/settings/lib/email-templates';
import { emailTemplateSchema, testEmailSchema } from '@/features/admin/settings/schemas/email-template.schema';

const row = (over: Record<string, unknown>) =>
  toEmailTemplate({ id: 1, tenant_id: null, code: 'ticket-answered', locale: 'en', subject: 'S', body: 'B', status: 'active', ...over });

describe('email templates', () => {
  it('lists the six PHP email settings templates', () => {
    expect(EMAIL_TEMPLATE_SPECS.map((s) => s.code)).toEqual([
      'subscription-will-expire',
      'subscription-expired',
      'reset-password-request',
      'password-reset-success',
      'ticket-answered',
      'ticket-open-closed',
    ]);
  });

  it('maps a backend row and keeps a null tenant as the platform default', () => {
    expect(row({ tenant_id: null }).tenantId).toBeNull();
    expect(row({ tenant_id: 7 }).tenantId).toBe('7');
    expect(row({}).subject).toBe('S');
  });

  it('prefers the tenant copy over the platform default for the same code and locale', () => {
    const list = [row({ id: 1, tenant_id: null, subject: 'default' }), row({ id: 2, tenant_id: 9, subject: 'own' })];
    expect(pickTemplate(list, 'ticket-answered', 'en')?.subject).toBe('own');
    expect(pickTemplate([list[0]], 'ticket-answered', 'en')?.subject).toBe('default');
    expect(pickTemplate(list, 'ticket-answered', 'bn')).toBeNull();
  });

  it('flags placeholders the template does not fill', () => {
    expect(unknownPlaceholders('Ticket #{{id}} is {{ status }} for {{name}} {{name}}', ['id', 'status'])).toEqual(['name']);
    expect(unknownPlaceholders('no tokens', [])).toEqual([]);
  });

  it('validates subject/body like the backend', () => {
    expect(emailTemplateSchema.safeParse({ subject: ' ', body: 'x' }).success).toBe(false);
    expect(emailTemplateSchema.safeParse({ subject: 'a'.repeat(256), body: 'x' }).success).toBe(false);
    expect(emailTemplateSchema.safeParse({ subject: 'Hi', body: 'Body' }).success).toBe(true);
    expect(testEmailSchema.safeParse({ toEmail: 'nope' }).success).toBe(false);
    expect(testEmailSchema.safeParse({ toEmail: 'ops@example.com' }).success).toBe(true);
  });
});
