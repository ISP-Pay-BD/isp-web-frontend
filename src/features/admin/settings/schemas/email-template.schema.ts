import { z } from 'zod';

/** Form → PUT /v1/email/templates {code, locale, subject, body}. Limits mirror the Rust validator. */
export const emailTemplateSchema = z.object({
  subject: z.string().trim().min(1, 'Subject is required').max(255, 'Subject is too long'),
  body: z.string().trim().min(1, 'Message body is required').max(20000, 'Message body is too long'),
});

export type EmailTemplateFormValues = z.infer<typeof emailTemplateSchema>;

/** POST /v1/email/templates/send-test {to_email, code, locale}. */
export const testEmailSchema = z.object({
  toEmail: z.string().trim().email('Enter a valid email address'),
});

export type TestEmailFormValues = z.infer<typeof testEmailSchema>;
