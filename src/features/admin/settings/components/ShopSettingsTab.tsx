'use client';

import Link from 'next/link';
import { Boxes, ExternalLink, ReceiptText, ShoppingBag } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/i18n/locale-context';

/** PHP `settings/pages/shop_settings.php`: the tab only points into the shop manager. */
export function ShopSettingsTab() {
  const t = useTranslations();
  const cards = [
    {
      icon: <Boxes className="h-5 w-5 text-blue-500" />,
      title: t('admin.settings.shop.catalogTitle', 'Equipment catalog'),
      desc: t('admin.settings.shop.catalogDesc', 'Set selling prices, stock and specs for routers, ONUs, cables and accessories shown in your customer portal.'),
      action: t('admin.settings.shop.catalogAction', 'Add & manage products'),
    },
    {
      icon: <ReceiptText className="h-5 w-5 text-amber-500" />,
      title: t('admin.settings.shop.ordersTitle', 'Customer orders'),
      desc: t('admin.settings.shop.ordersDesc', 'Track orders placed by your subscribers, update delivery status and contact them.'),
      action: t('admin.settings.shop.ordersAction', 'View customer orders'),
    },
  ];
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-b border-border/50 pb-4 flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-primary" /> {t('admin.settings.shop.title', 'Shop & equipment')}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('admin.settings.shop.desc', 'Manage the equipment your customers can buy from the customer portal.')}
          </CardDescription>
        </div>
        <Button size="sm" className="text-xs" render={<Link href="/admin/shop" />}>
          <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> {t('admin.settings.shop.open', 'Open shop manager')}
        </Button>
      </CardHeader>
      <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
        {cards.map((c) => (
          <div key={c.title} className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              {c.icon} {c.title}
            </div>
            <p className="text-xs text-muted-foreground">{c.desc}</p>
            <Button size="sm" variant="outline" className="w-full text-xs" render={<Link href="/admin/shop" />}>
              {c.action}
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
