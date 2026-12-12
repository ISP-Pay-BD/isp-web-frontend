'use client';

import { use, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { http } from '@/lib/api/client';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatBdt } from '@/lib/format';
import { useTranslations } from '@/i18n/locale-context';

interface PublicPlan {
  id: number;
  name: string;
  billing_model: string;
  price_cents: number;
}

interface PublicSubscriptionInfo {
  tenant_id: number;
  company_name: string;
  slug: string;
  tenant_status: string;
  plan_id: number | null;
  plan_name: string | null;
  subscription_status: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  plans: PublicPlan[];
}

export default function PublicSubscriptionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const t = useTranslations();
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [provider, setProvider] = useState('bkash');
  const [trxId, setTrxId] = useState('');
  const [payerNumber, setPayerNumber] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const infoQuery = useQuery({
    queryKey: ['public', 'subscription', token],
    queryFn: ({ signal }) => http.get<PublicSubscriptionInfo>(`/v1/public/subscription/${token}`, undefined, signal),
  });

  const renewMutation = useMutation({
    mutationFn: () =>
      http.post<{ reference: string; amount_bdt: number }>(`/v1/public/subscription/${token}/renew`, {
        plan_id: Number(selectedPlanId || infoQuery.data?.plan_id),
        provider,
        trx_id: trxId.trim() || undefined,
        payer_number: payerNumber.trim() || undefined,
      }),
    onSuccess: (res) => {
      setSubmittedRef(res.reference);
      toast.success(t('public.subscription.submitted', 'Renewal request submitted'));
    },
    onError: (err) => handleApiError(err),
  });

  if (infoQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-muted-foreground">
        {t('common.loading', 'Loading...')}
      </div>
    );
  }

  if (infoQuery.isError || !infoQuery.data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full border-border/60">
          <CardHeader>
            <CardTitle>{t('public.subscription.invalidTitle', 'Invalid subscription link')}</CardTitle>
            <CardDescription>
              {t('public.subscription.invalidDesc', 'This subscription link is invalid or has expired.')}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const info = infoQuery.data;
  const activePlanId = selectedPlanId || (info.plan_id ? String(info.plan_id) : String(info.plans[0]?.id ?? ''));

  return (
    <div className="min-h-screen bg-muted/20 py-10 px-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="border-border/60">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-xl">{info.company_name}</CardTitle>
                <CardDescription className="font-mono text-xs">{info.slug}</CardDescription>
              </div>
              <Badge variant="outline" className="capitalize">
                {info.subscription_status ?? info.tenant_status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">{t('public.subscription.currentPlan', 'Current plan')}</div>
              <div className="font-semibold">{info.plan_name ?? '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">{t('public.subscription.periodEnd', 'Expires')}</div>
              <div className="font-mono text-xs">{info.current_period_end ?? info.trial_ends_at ?? '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">{t('public.subscription.status', 'Status')}</div>
              <div className="capitalize">{info.subscription_status ?? '—'}</div>
            </div>
          </CardContent>
        </Card>

        {submittedRef ? (
          <Card className="border-emerald-500/40 bg-emerald-500/5">
            <CardContent className="p-6 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <div className="font-semibold">{t('public.subscription.submittedTitle', 'Renewal Request Recorded')}</div>
                <p className="text-muted-foreground">
                  {t('public.subscription.refLabel', 'Invoice reference')}: <span className="font-mono font-semibold text-foreground">{submittedRef}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                {t('public.subscription.renewTitle', 'Renew Subscription')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t('public.subscription.selectPlan', 'Select Package')}</Label>
                <select
                  value={activePlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {info.plans.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} — ৳{formatBdt(p.price_cents / 100)} ({p.billing_model})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>{t('public.subscription.method', 'Payment method')}</Label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="manual">Manual / Cash</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('public.subscription.payerNumber', 'Payer number')}</Label>
                  <Input value={payerNumber} onChange={(e) => setPayerNumber(e.target.value)} placeholder="01XXXXXXXXX" />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('public.subscription.trxId', 'Transaction ID')}</Label>
                  <Input value={trxId} onChange={(e) => setTrxId(e.target.value)} placeholder="TrxID" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {t('public.subscription.signedNote', 'Verified signed portal link')}
                </span>
                <Button disabled={!activePlanId || renewMutation.isPending} onClick={() => renewMutation.mutate()}>
                  {renewMutation.isPending
                    ? t('common.submitting', 'Submitting...')
                    : t('public.subscription.submit', 'Submit Renewal')}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
