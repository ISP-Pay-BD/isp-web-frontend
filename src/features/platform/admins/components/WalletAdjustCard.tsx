'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslations } from '@/i18n/locale-context';
import { handleApiError } from '@/lib/api/utils/error-handler';
import { useAdjustAdminWallet } from '../hooks/use-admin-management';

/** Manual wallet adjustment — PHP `admin_subscription.php` / `Admin::walletAdjust`. */
export function WalletAdjustCard({ adminId }: { adminId: string }) {
  const t = useTranslations();
  const adjust = useAdjustAdminWallet(adminId);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [confirming, setConfirming] = useState(false);
  const ready = Number(amount) !== 0 && Number.isFinite(Number(amount)) && description.trim() !== '';

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) setConfirming(true);
  };

  const apply = () => {
    setConfirming(false);
    adjust.mutate(
      { amount, description: description.trim() },
      {
        onSuccess: () => {
          setAmount('');
          setDescription('');
          toast.success(t('platform.admins.wallet.saved', 'Wallet adjusted'));
        },
        onError: (err) => handleApiError(err),
      },
    );
  };

  return (
    <Card className="border-border/60 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle className="text-base">{t('platform.admins.wallet.title', 'Manual wallet adjustment')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_1fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="wallet-amount">{t('platform.admins.wallet.amount', 'Amount (৳, negative to deduct)')}</Label>
            <Input id="wallet-amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wallet-reason">{t('platform.admins.wallet.reason', 'Reason (ledger note)')}</Label>
            <Input id="wallet-reason" maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button type="submit" disabled={!ready || adjust.isPending}>
            {t('platform.admins.wallet.apply', 'Apply adjustment')}
          </Button>
        </form>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('platform.admins.wallet.confirm', 'Apply this wallet adjustment?')}
        description={`৳${amount} · ${description.trim()}`}
        confirmLabel={t('common.confirm', 'Confirm')}
        onConfirm={apply}
      />
    </Card>
  );
}
