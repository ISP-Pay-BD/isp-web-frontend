'use client';

import { MapPin, User, ArrowUpRight, Layers, BadgeCheck } from 'lucide-react';
import type { CustomerDetail } from '../../types';
import { GeoMap } from '@/components/shared/GeoMap';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslations } from '@/i18n/locale-context';
import { dash, ymd } from './detail-format';

/** Subscriber account & master information card. */
export function AccountProfileCard({ customer }: { customer: CustomerDetail }) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <User className="text-primary h-4 w-4" />
          {t('admin.customers.detail.accountProfile', 'Subscriber Account & Profile')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.fullName', 'Full Name')}
            </span>
            <div className="text-foreground text-sm font-semibold">{customer.name}</div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.mobilePhone', 'Mobile Phone')}
            </span>
            <div className="text-foreground font-mono text-sm font-semibold">
              {dash(customer.phone)}
            </div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.email', 'Email Address')}
            </span>
            <div className="text-foreground truncate text-sm font-semibold">
              {dash(customer.email)}
            </div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.serviceArea', 'Service Area')}
            </span>
            <div className="text-foreground text-sm font-semibold">
              {dash(customer.areaName)}{' '}
              {customer.subAreaName ? `(${customer.subAreaName})` : ''}
            </div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.joined', 'Joined Date')}
            </span>
            <div className="text-foreground font-mono text-sm font-semibold">
              {ymd(customer.createdAt)}
            </div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.nid', 'National ID (NID)')}
            </span>
            <div className="text-foreground flex items-center gap-1.5 font-mono text-sm font-semibold">
              {dash(customer.nidNumber)}
              {customer.nidVerified && (
                <BadgeCheck
                  className="h-3.5 w-3.5 text-emerald-500"
                  aria-label={t('admin.customers.detail.nidVerified', 'NID verified')}
                />
              )}
            </div>
          </div>

          <div className="border-border/60 bg-muted/20 space-y-0.5 rounded-lg border p-2.5 sm:col-span-2">
            <span className="text-muted-foreground text-xs">
              {t('admin.customers.detail.address', 'Installation Address')}
            </span>
            <div className="text-foreground text-sm font-semibold">
              {dash(customer.address)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Physical line & fiber specs card (rendered only with connection details). */
export function FiberSpecsCard({ conn }: { conn: CustomerDetail['connection'] }) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <Layers className="text-primary h-4 w-4" />
          {t('admin.customers.detail.fiberSpecs', 'Physical Line & Fiber Specs')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
          {(
            [
              [
                'lineType',
                t('admin.customers.detail.specLineType', 'Connection Type'),
                conn.lineType,
              ],
              [
                'cable',
                t('admin.customers.detail.specCable', 'Cable (m)'),
                conn.cableRequirement,
              ],
              [
                'fiberCode',
                t('admin.customers.detail.specFiberCode', 'Fiber Code'),
                conn.fiberCode,
              ],
              [
                'coreColor',
                t('admin.customers.detail.specCoreColor', 'Core Color'),
                conn.coreColor,
              ],
              [
                'cores',
                t('admin.customers.detail.specCores', 'Number of Core'),
                conn.numberOfCore,
              ],
              [
                'clientType',
                t('admin.customers.detail.specClientType', 'Client Type'),
                conn.clientType,
              ],
              [
                'billing',
                t('admin.customers.detail.specBilling', 'Billing Status'),
                conn.billingStatus,
              ],
              ['otc', 'OTC', conn.otc],
              ['onuMac', t('admin.customers.detail.onuMac', 'ONU MAC'), conn.onuMac],
              [
                'vendor',
                t('admin.customers.detail.specVendor', 'Vendor'),
                conn.vendorName,
              ],
              [
                'connectedBy',
                t('admin.customers.detail.specConnectedBy', 'Connected By'),
                conn.connectedBy,
              ],
              [
                'wifiUser',
                t('admin.customers.detail.specWifiUser', 'WiFi Router User'),
                conn.routerUsername,
              ],
            ] as const
          ).map(([key, label, value]) => (
            <div
              key={key}
              className="border-border/60 bg-muted/20 rounded-lg border p-2.5"
            >
              <span className="text-muted-foreground block text-xs">{label}</span>
              <span className="text-foreground font-semibold break-all capitalize">
                {dash(value)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/** Address & geographical map card. */
export function LocationMapCard({ customer }: { customer: CustomerDetail }) {
  const t = useTranslations();
  return (
    <Card className="border-border/70 bg-card/60 backdrop-blur-md">
      <CardHeader className="border-border/50 border-b pb-3">
        <CardTitle className="text-foreground flex items-center gap-2 text-sm font-semibold">
          <MapPin className="text-primary h-4 w-4" />
          {t('admin.customers.detail.mapTitle', 'Geographical Location & Installation Map')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        {customer.latitude !== undefined && customer.longitude !== undefined ? (
          <div className="space-y-3">
            <div className="border-border/70 overflow-hidden rounded-xl border shadow-sm">
              <GeoMap
                markers={[
                  {
                    id: customer.id,
                    latitude: customer.latitude,
                    longitude: customer.longitude,
                    color: '#f75803',
                    label: customer.name,
                  },
                ]}
                height={180}
                initialZoom={14}
                showNavigation={false}
              />
            </div>

            <div className="bg-muted/20 border-border/60 space-y-1.5 rounded-lg border p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {t('admin.customers.detail.gps', 'GPS Coordinates:')}
                </span>
                <span className="text-foreground font-mono font-semibold">
                  {customer.latitude.toFixed(4)}, {customer.longitude.toFixed(4)}
                </span>
              </div>
              <a
                href={`https://www.google.com/maps?q=${customer.latitude},${customer.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary flex items-center justify-center gap-1 pt-1 text-xs font-semibold hover:underline"
              >
                {t('admin.customers.detail.openMaps', 'Open in Google Maps')}{' '}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground space-y-1 py-8 text-center text-xs">
            <MapPin className="text-muted-foreground/40 mx-auto h-6 w-6" />
            <p>
              {t(
                'admin.customers.detail.noGps',
                'No GPS coordinates mapped for this subscriber.',
              )}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
