'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '@/lib/api/client';
import { toEmailTemplate } from '../lib/email-templates';
import type { EmailLocale, EmailTemplate } from '../types';

const KEY = ['admin', 'settings', 'email-templates'] as const;

/** GET /v1/email/templates — tenant overrides plus the platform defaults. */
export function useEmailTemplates(enabled = true) {
  return useQuery({
    queryKey: KEY,
    queryFn: async ({ signal }): Promise<EmailTemplate[]> => {
      const rows = await http.get<unknown[]>('/v1/email/templates', undefined, signal);
      return (Array.isArray(rows) ? rows : []).map(toEmailTemplate);
    },
    enabled,
  });
}

export interface SaveEmailTemplateInput {
  code: string;
  locale: EmailLocale;
  subject: string;
  body: string;
}

/** PUT /v1/email/templates — creates or updates the tenant's own copy. */
export function useSaveEmailTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveEmailTemplateInput) =>
      toEmailTemplate(
        await http.put<unknown>('/v1/email/templates', {
          code: input.code,
          locale: input.locale,
          subject: input.subject.trim(),
          body: input.body.trim(),
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

/** POST /v1/email/templates/send-test — renders the saved template and queues it. */
export function useSendTestTemplate() {
  return useMutation({
    mutationFn: (input: { toEmail: string; code: string; locale: EmailLocale }) =>
      http.post<unknown>('/v1/email/templates/send-test', { to_email: input.toEmail.trim(), code: input.code, locale: input.locale }),
  });
}
