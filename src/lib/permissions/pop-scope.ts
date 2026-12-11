import type { AccessData } from '@/lib/api/services/access.service';
import type { PermissionCode } from './codes.generated';

/**
 * Codes whose every endpoint is ISP-level in the backend (`require_isp_wide`): a POP-bound login gets
 * 404 there even when it holds the code. Codes with a POP-allowed endpoint as well (`Customers.Delete`,
 * `Dunning.Edit`, ...) are not listed; their ISP-level buttons check `useIsPopScoped()` themselves.
 */
const ISP_WIDE_CODES: readonly PermissionCode[] = [
  'Acs.Manage', 'Areas.Create', 'Areas.Delete', 'Areas.Edit', 'BandwidthSla.Create', 'BandwidthSla.Delete',
  'BandwidthSla.Edit', 'BillingPolicy.Edit', 'Commissions.Manage', 'Compliance.Export', 'Contracts.Manage',
  'CreditNotes.Create', 'DataExport.Create', 'DataExport.Delete', 'DataExport.Download', 'Deposits.Manage',
  'Developers.Manage', 'Fraud.Manage', 'GuestPayouts.Approve', 'GuestPayouts.Configure', 'GuestPayouts.SendNow',
  'GuestVouchers.Generate', 'GuestWifi.Configure', 'MovieServers.Manage', 'NetworkControl.Edit',
  'NetworkMap.Create', 'NetworkMap.Delete', 'NetworkWatch.Create', 'NetworkWatch.Delete', 'NetworkWatch.Edit',
  'News.Manage', 'Noc.Manage', 'Olt.Create', 'Olt.Delete', 'Olt.Edit', 'PopPackages.Manage',
  'PopTransactions.Delete', 'Pops.Create', 'Pops.Delete', 'Pops.Edit', 'Pops.LoginAs', 'Pops.Suspend',
  'Push.Send', 'Radius.Nas', 'RecycleBin.DeleteForever', 'RecycleBin.Empty', 'RecycleBin.Restore',
  'Routers.Create', 'Routers.Delete', 'Routers.Edit', 'Sms.Delete', 'Sms.Send', 'StaffNotice.Manage', 'Tax.Edit',
  'UsageAlerts.Edit', 'Vpn.Manage', 'WhatsApp.AiReply', 'WhatsApp.PairSession', 'WhatsApp.Templates',
  'Wireless.Manage',
];

/** The permissions the account can really use in its scope. */
export function forScope(
  scope: AccessData['scope'] | null | undefined,
  permissions: Record<string, boolean>,
): Record<string, boolean> {
  if (scope?.type !== 'pop_subtree') return permissions;
  const usable = { ...permissions };
  for (const code of ISP_WIDE_CODES) delete usable[code];
  return usable;
}
