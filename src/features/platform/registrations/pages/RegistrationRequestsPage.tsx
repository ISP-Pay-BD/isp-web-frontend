'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Mail, MapPin, Phone, X } from 'lucide-react';
import { toast } from 'sonner';
import { http } from '@/lib/api/client';
import { PlatformPageHeader } from '@/features/platform/shared';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslations } from '@/i18n/locale-context';
import { Can } from '@/lib/permissions';

/** One row of `GET /v1/platform/registration/requests` (BE `RegistrationRequest`). */
export interface RegistrationRequest {
  id: number;
  tenant_slug: string | null;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  division: string | null;
  district: string | null;
  upazilla: string | null;
  message: string | null;
  status: string;
}

/** `POST .../approve` answer (BE `RegistrationDecision`). */
interface RegistrationDecision {
  tenant_slug?: string | null;
  owner_password?: string;
}

const QUERY_KEY = ['platform', 'registration-requests'];

/**
 * L1-13 — the public "Register your ISP" form stores requests that only a
 * super admin can approve; until now there was no screen for it. Lists the
 * pending requests and approves (optional slug) or rejects each one.
 */
export function RegistrationRequestsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [slugs, setSlugs] = useState<Record<number, string>>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      http.get<RegistrationRequest[]>('/v1/platform/registration/requests', undefined, signal),
  });

  const approve = useMutation({
    mutationFn: ({ id, slug }: { id: number; slug?: string }) =>
      http.post<RegistrationDecision>(
        `/v1/platform/registration/requests/${id}/approve`,
        slug ? { slug } : {},
      ),
    onSuccess: (decision) => {
      const slug = decision?.tenant_slug ?? '';
      if (decision?.owner_password) {
        toast.success(
          t(
            'platform.registrations.approvedWithPassword',
            'Approved as {slug}. One-time owner password: {password}',
            {
              slug,
              password: decision.owner_password,
            },
          ),
          { duration: 30000 },
        );
      } else {
        toast.success(
          t('platform.registrations.approved', 'Approved as {slug}. The owner was emailed.', {
            slug,
          }),
        );
      }
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['platform', 'tenants'] });
    },
  });

  const reject = useMutation({
    mutationFn: (id: number) => http.post(`/v1/platform/registration/requests/${id}/reject`, {}),
    onSuccess: () => {
      toast.success(t('platform.registrations.rejected', 'Request rejected'));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  if (isLoading) return <PageSkeleton variant="table" rows={5} />;
  if (error || !data) {
    return (
      <EmptyState
        variant="error"
        title={t('platform.registrations.loadFailed', 'Failed to load registration requests')}
        description={error instanceof Error ? error.message : undefined}
        actionLabel={t('common.retry', 'Retry')}
        onAction={() => refetch()}
      />
    );
  }

  const busy = approve.isPending || reject.isPending;

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        title={t('platform.registrations.title', 'ISP Registration Requests')}
        subtitle={t(
          'platform.registrations.subtitle',
          'Sign-ups from the public "Register your ISP" page waiting for approval',
        )}
        breadcrumb={[
          { label: t('common.crumb.platform', 'Platform'), href: '/platform/dashboard' },
          { label: t('platform.registrations.crumb', 'Registrations') },
        ]}
      />

      {data.length === 0 ? (
        <EmptyState
          title={t('platform.registrations.empty', 'No pending requests')}
          description={t('platform.registrations.emptyHint', 'New ISP sign-ups will appear here.')}
        />
      ) : (
        <div className="space-y-3">
          {data.map((r) => {
            const place = [r.upazilla, r.district, r.division].filter(Boolean).join(', ');
            return (
              <Card key={r.id}>
                <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-1 text-sm">
                    <p className="text-foreground font-semibold">
                      {r.company || r.name}
                      {r.company ? (
                        <span className="text-muted-foreground font-normal"> · {r.name}</span>
                      ) : null}
                    </p>
                    <p className="text-muted-foreground flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" aria-hidden /> {r.email}
                    </p>
                    {r.phone ? (
                      <p className="text-muted-foreground flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" aria-hidden /> {r.phone}
                      </p>
                    ) : null}
                    {place ? (
                      <p className="text-muted-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" aria-hidden /> {place}
                      </p>
                    ) : null}
                    {r.message ? (
                      <p className="text-foreground/80 pt-1 whitespace-pre-line">{r.message}</p>
                    ) : null}
                  </div>
                  <Can code="Platform.Registrations.Approve">
                    <div className="flex shrink-0 flex-col gap-2 md:w-64">
                      <Input
                        aria-label={t('platform.registrations.slugLabel', 'Tenant slug (optional)')}
                        placeholder={
                          r.tenant_slug ||
                          t('platform.registrations.slugPlaceholder', 'slug (auto if empty)')
                        }
                        value={slugs[r.id] ?? ''}
                        onChange={(e) => setSlugs((s) => ({ ...s, [r.id]: e.target.value }))}
                        className="h-9 text-xs"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1 gap-1"
                          disabled={busy}
                          onClick={() =>
                            approve.mutate({ id: r.id, slug: slugs[r.id]?.trim() || undefined })
                          }
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden />
                          {t('platform.registrations.approve', 'Approve')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 gap-1"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                t(
                                  'platform.registrations.confirmReject',
                                  'Reject this registration request?',
                                ),
                              )
                            ) {
                              reject.mutate(r.id);
                            }
                          }}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden />
                          {t('platform.registrations.reject', 'Reject')}
                        </Button>
                      </div>
                    </div>
                  </Can>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
