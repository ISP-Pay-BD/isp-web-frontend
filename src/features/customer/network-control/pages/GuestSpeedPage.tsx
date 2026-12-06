'use client';

import { Gauge } from 'lucide-react';
import { CustomerPageShell } from '@/features/customer/shared/components/CustomerPageShell';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocale } from '@/i18n/locale-context';
import { WeekGrid } from '@/features/admin/network-control/components/WeekGrid';
import { mbps } from '@/features/admin/network-control/types';
import { useOwnerSpeedSchedule } from '../hooks/useParental';

/** Read-only guest speed schedule of the customer's shared routers. */
export function GuestSpeedPage() {
  const { t } = useLocale();
  const data = useOwnerSpeedSchedule();
  const o = data.data;

  return (
    <CustomerPageShell
      title={t('customer.guestSpeed.title', 'Guest speed schedule')}
      subtitle={t(
        'customer.guestSpeed.subtitle',
        'The speed guests get on your shared Wi-Fi at each hour of the week. Your ISP sets this schedule.',
      )}
      breadcrumbs={[
        { label: t('customer.common.crumb', 'Customer'), href: '/customer/dashboard' },
        { label: t('customer.guestSpeed.guestWifi', 'Guest Wi-Fi'), href: '/customer/guest-wifi' },
        { label: t('customer.guestSpeed.crumb', 'Speed schedule') },
      ]}
    >
      {data.isError ? (
        <EmptyState
          variant="error"
          title={t('customer.guestSpeed.loadFailed', 'Could not load the speed schedule')}
          description={data.error?.message}
          actionLabel={t('common.retry', 'Retry')}
          onAction={() => data.refetch()}
        />
      ) : data.isLoading || !o ? (
        <Skeleton className="h-64 w-full" />
      ) : o.spots.length === 0 ? (
        <EmptyState
          title={t('customer.guestSpeed.noSpots', 'You do not share guest Wi-Fi yet')}
          description={t(
            'customer.guestSpeed.noSpotsDesc',
            'Ask your ISP to turn on guest Wi-Fi sharing on your router.',
          )}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {o.spots.map((s) => (
              <Card key={s.spotId}>
                <CardContent className="flex items-center gap-3 p-4">
                  <Gauge className="text-primary h-5 w-5" />
                  <div>
                    <p className="text-sm font-medium">{s.spotName}</p>
                    <p className="text-muted-foreground text-xs">
                      {t('customer.guestSpeed.now', 'Now: ↓{down} ↑{up}', {
                        down: mbps(s.downKbps),
                        up: mbps(s.upKbps),
                      })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {t('customer.guestSpeed.week', 'This week')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {o.windows.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {t(
                    'customer.guestSpeed.noWindows',
                    'Guests always get the normal speed of your spot.',
                  )}
                </p>
              ) : (
                <WeekGrid windows={o.windows} />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </CustomerPageShell>
  );
}
