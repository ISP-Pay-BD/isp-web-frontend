'use client';

import { useCan } from '@/lib/permissions';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n/locale-context';
import { useSendPayout } from '../hooks/useGuestPayments';

/** Queues one owner payout request for an automatic bKash transfer. */
export function SendByBkashButton({ payoutId }: { payoutId: number }) {
  const { t } = useLocale();
  const send = useSendPayout();
  const canSend = useCan()('GuestPayouts.SendNow');
  if (!canSend) return null;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={t('admin.guestPay.auto.sendBkash', 'Send by bKash')}
      title={t('admin.guestPay.auto.sendBkash', 'Send by bKash')}
      disabled={send.isPending}
      onClick={() =>
        send.mutate(payoutId, {
          onSuccess: () => toast.success(t('admin.guestPay.auto.requeued', 'Queued for bKash')),
        })
      }
    >
      <Send className="h-4 w-4" />
    </Button>
  );
}
