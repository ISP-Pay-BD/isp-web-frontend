'use client';

import { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  Smartphone,
  Apple,
  Globe,
  Users,
  CheckCircle2,
  Sparkles,
  History,
  Building2,
  RefreshCw,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from '@/i18n/locale-context';
import { pushService, type CreateCampaignPayload } from '@/lib/api/services/push.service';
import { PageSkeleton } from '@/components/shared/LoadingSkeleton';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import {
  usePushCampaigns,
  usePushStatus,
  useSendPushCampaign,
  useSendTestPush,
} from '../hooks/use-push-campaigns';

const APP_SCREENS = [
  { value: '', label: 'Default (App Home)' },
  { value: '/customer/dashboard', label: 'Customer Dashboard' },
  { value: '/customer/payments', label: 'Customer Payments' },
  { value: '/customer/tickets', label: 'Support Tickets' },
  { value: '/customer/profile', label: 'Customer Profile' },
  { value: '/admin/dashboard', label: 'Admin Dashboard' },
  { value: '/admin/customers', label: 'Subscribers List' },
  { value: '__custom__', label: 'Custom URL / Deep-link...' },
];

export function PushCampaignPage() {
  const t = useTranslations();
  const statusQuery = usePushStatus();
  const campaignsQuery = usePushCampaigns();
  const status = statusQuery.data ?? null;
  const campaigns = campaignsQuery.data ?? [];
  const loading = statusQuery.isPending || campaignsQuery.isPending;
  const loadFailed = statusQuery.isError || campaignsQuery.isError;

  // Campaign Form
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'all' | 'customers' | 'resellers' | 'employees'>('all');
  const [tenantId, setTenantId] = useState('');
  const [targetUserIdsText, setTargetUserIdsText] = useState('');
  const [screenChoice, setScreenChoice] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const sendCampaign = useSendPushCampaign();
  const sendTest = useSendTestPush();
  const sending = sendCampaign.isPending;
  const testing = sendTest.isPending;
  const [confirmBroadcast, setConfirmBroadcast] = useState(false);

  const tenantsQuery = useQuery({
    queryKey: ['push', 'tenants'],
    queryFn: ({ signal }) => pushService.getTenants(signal),
    retry: false,
  });

  const reachQuery = useQuery({
    queryKey: ['push', 'recipients', audience],
    queryFn: ({ signal }) => pushService.getRecipients(audience, signal),
  });

  useEffect(() => {
    if (loadFailed) toast.error(t('admin.push.loadFailed', 'Failed to load push notification metrics'));
  }, [loadFailed, t]);

  const handleSendCampaign = () => {
    if (!title.trim()) {
      toast.error(t('admin.push.titleRequired', 'Campaign title is required'));
      return;
    }
    if (!body.trim()) {
      toast.error(t('admin.push.bodyRequired', 'Notification message body is required'));
      return;
    }
    setConfirmBroadcast(true);
  };

  const resolvedActionUrl = screenChoice === '__custom__' ? actionUrl.trim() : screenChoice;

  const executeSendCampaign = () => {
    setConfirmBroadcast(false);
    const parsedUserIds = targetUserIdsText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    const payload: CreateCampaignPayload = {
      title: title.trim(),
      body: body.trim(),
      audience_type: tenantId ? 'tenant' : audience,
      tenant_id: tenantId ? Number(tenantId) : undefined,
      target_user_ids: parsedUserIds.length > 0 ? parsedUserIds : undefined,
      action_url: resolvedActionUrl || undefined,
      image_url: imageUrl.trim() || undefined,
    };
    sendCampaign.mutate(payload, {
      onSuccess: () => {
        toast.success(t('admin.push.broadcastSuccess', 'Push campaign broadcasted successfully!'));
        setTitle('');
        setBody('');
        setActionUrl('');
        setScreenChoice('');
        setImageUrl('');
        setTargetUserIdsText('');
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : t('admin.push.broadcastFailed', 'Failed to broadcast campaign');
        toast.error(msg);
      },
    });
  };

  const handleSendTest = () => {
    if (!title.trim() && !body.trim()) {
      toast.error(t('admin.push.testRequired', 'Please enter a title and message body for test'));
      return;
    }

    sendTest.mutate(
      {
        title: title.trim() || t('admin.push.testTitleDefault', 'Test Push Notification'),
        body: body.trim() || t('admin.push.testBodyDefault', 'This is a test notification from ISP Billing system.'),
      },
      {
        onSuccess: (res) => {
          toast.success(res.message || t('admin.push.testSuccess', 'Test push notification queued!'));
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : t('admin.push.testFailed', 'Failed to send test push');
          toast.error(msg);
        },
      },
    );
  };

  if (loading) return <PageSkeleton variant="table" rows={6} />;

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Bell className="h-7 w-7 text-primary" />
            {t('admin.push.title', 'FCM Push Notifications')}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t('admin.push.subtitle', 'Dispatch instant push notifications to mobile and web app users for billing alerts, offers, and outages.')}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Users className="h-4 w-4 text-primary" />
            Total Devices
          </div>
          <div className="text-2xl font-bold font-mono mt-2">{status?.total_devices ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">Registered tokens</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Smartphone className="h-4 w-4 text-emerald-500" />
            Android
          </div>
          <div className="text-2xl font-bold font-mono mt-2">{status?.android_devices ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">Google FCM tokens</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Apple className="h-4 w-4 text-blue-500" />
            iOS
          </div>
          <div className="text-2xl font-bold font-mono mt-2">{status?.ios_devices ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">Apple APNs devices</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Globe className="h-4 w-4 text-amber-500" />
            Web Browser
          </div>
          <div className="text-2xl font-bold font-mono mt-2">{status?.web_devices ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">Web push subscribers</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
            <Building2 className="h-4 w-4 text-indigo-500" />
            Active Tenants
          </div>
          <div className="text-2xl font-bold font-mono mt-2">{status?.active_tenants ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">ISPs with active tokens</p>
        </Card>
      </div>

      {/* Campaign Sender & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Compose Push Broadcast
            </CardTitle>
            <CardDescription>
              Deliver real-time message to subscriber screens via Firebase Cloud Messaging.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Title *</Label>
              <Input
                placeholder="e.g. Scheduled Network Maintenance Tonight"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Notification Message *</Label>
              <Textarea
                placeholder="e.g. Dear customer, our upstream provider will undergo routine fiber maintenance from 2:00 AM to 5:00 AM."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="text-xs h-24 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tenantsQuery.data && tenantsQuery.data.length > 0 ? (
                <div className="space-y-1.5">
                  <Label htmlFor="push-tenant" className="text-xs font-semibold">
                    {t('admin.push.ispTenant', 'ISP / Tenant (Optional)')}
                  </Label>
                  <select
                    id="push-tenant"
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="">{t('admin.push.allIsps', 'All ISPs (Platform-wide)')}</option>
                    {tenantsQuery.data.map((ten) => (
                      <option key={ten.tenant_id} value={String(ten.tenant_id)}>
                        {ten.company_name} ({ten.device_count})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">{t('admin.push.targetAudience', 'Target Audience')}</Label>
                  {reachQuery.data ? (
                    <span className="text-xs font-mono text-primary">
                      {t('admin.push.reachCount', 'Est. reach: {n}', { n: reachQuery.data.count })}
                    </span>
                  ) : null}
                </div>
                <Select value={audience} onValueChange={(v) => v && setAudience(v as typeof audience)}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('admin.push.audAll', 'All Users (Broad Reach)')}</SelectItem>
                    <SelectItem value="customers">{t('admin.push.audCustomers', 'Customers Only')}</SelectItem>
                    <SelectItem value="resellers">{t('admin.push.audResellers', 'Resellers Only')}</SelectItem>
                    <SelectItem value="employees">{t('admin.push.audEmployees', 'Employees & Technicians')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="push-screen" className="text-xs font-semibold">
                  {t('admin.push.opensOnTap', 'Opens on Tap (App Screen)')}
                </Label>
                <select
                  id="push-screen"
                  value={screenChoice}
                  onChange={(e) => setScreenChoice(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                >
                  {APP_SCREENS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                {screenChoice === '__custom__' ? (
                  <Input
                    placeholder="/customer/payments or https://..."
                    value={actionUrl}
                    onChange={(e) => setActionUrl(e.target.value)}
                    className="text-xs mt-1.5"
                  />
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="push-users" className="text-xs font-semibold">
                  {t('admin.push.specificUsers', 'Specific User IDs (Optional, comma-separated)')}
                </Label>
                <Input
                  id="push-users"
                  placeholder="e.g. 12, 45, 78"
                  value={targetUserIdsText}
                  onChange={(e) => setTargetUserIdsText(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Banner Image URL (Optional)</Label>
              <Input
                placeholder="https://example.com/banner.png"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="text-xs"
              />
            </div>
          </CardContent>
          <CardFooter className="flex items-center justify-between border-t pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSendTest}
              disabled={testing || sending}
              className="text-xs"
            >
              {testing ? 'Sending Test...' : 'Send Test to My Device'}
            </Button>
            <Button
              size="sm"
              onClick={handleSendCampaign}
              disabled={sending || testing}
              className="gap-2 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              {sending ? 'Broadcasting...' : 'Broadcast Push Notification'}
            </Button>
          </CardFooter>
        </Card>

        {/* Live Mobile Mockup Preview */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-muted-foreground" />
              Device Lockscreen Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-[280px] rounded-2xl bg-slate-900 text-white p-4 shadow-2xl border border-slate-700/60 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <div className="h-3.5 w-3.5 rounded bg-primary flex items-center justify-center">
                    <Bell className="h-2 w-2 text-white" />
                  </div>
                  <span className="font-semibold uppercase tracking-wider text-xs text-slate-300">ISP Billing</span>
                </div>
                <span>Just now</span>
              </div>

              <div>
                <h5 className="font-bold text-xs text-slate-100">
                  {title.trim() || 'Notification Title'}
                </h5>
                <p className="text-xs text-slate-300 mt-1 line-clamp-3">
                  {body.trim() || 'Your notification message preview will render here just as it appears on customer phones.'}
                </p>
              </div>

              {imageUrl && (
                <div className="rounded-lg overflow-hidden border border-slate-700/60 aspect-video bg-slate-800">
                  {/* User-uploaded / remote image on an arbitrary host; next/image needs a remotePatterns entry, so keep <img>. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl} alt="preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Dispatch History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" />
              {t('admin.push.historyTitle', 'Campaign Dispatch History')}
            </CardTitle>
            <CardDescription>
              {t('admin.push.historyDesc', 'Audit log of sent push campaigns and delivery metrics.')}
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void campaignsQuery.refetch()}
            disabled={campaignsQuery.isFetching}
            className="text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${campaignsQuery.isFetching ? 'animate-spin' : ''}`} />
            {t('common.refresh', 'Refresh')}
          </Button>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.push.colCampaign', 'Campaign')}</TableHead>
              <TableHead>{t('admin.push.colAudience', 'Audience')}</TableHead>
              <TableHead>{t('admin.push.colTargets', 'Targets')}</TableHead>
              <TableHead>{t('admin.push.colDelivered', 'Delivered')}</TableHead>
              <TableHead>{t('admin.push.colFailed', 'Failed')}</TableHead>
              <TableHead>{t('admin.push.colSentBy', 'Sent by')}</TableHead>
              <TableHead>{t('admin.push.colStatus', 'Status')}</TableHead>
              <TableHead className="text-right">{t('admin.push.colSentTime', 'Sent Time')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground text-xs">
                  {t('admin.push.emptyHistory', 'No push campaigns recorded yet.')}
                </TableCell>
              </TableRow>
            ) : (
              campaigns.slice((historyPage - 1) * 10, historyPage * 10).map((c) => {
                const st = c.status.toLowerCase();
                const tone = st === 'failed' ? 'danger' : st === 'queued' || st === 'sending' || st === 'pending' ? 'warning' : 'success';
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-semibold text-xs text-foreground">{c.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{c.body}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {c.audience_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">{c.total_targets}</TableCell>
                    <TableCell className="font-mono text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      {c.successful_deliveries}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-red-500 font-semibold">
                      {c.failed_deliveries}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{c.admin_id}
                    </TableCell>
                    <TableCell>
                      <Badge tone={tone} className="gap-1 capitalize">
                        <CheckCircle2 className="h-3 w-3" /> {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {c.sent_at || c.created_at || '—'}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        {campaigns.length > 10 ? (
          <div className="flex items-center justify-end gap-2 p-3 border-t text-xs">
            <Button size="sm" variant="outline" disabled={historyPage <= 1} onClick={() => setHistoryPage((p) => p - 1)}>
              {t('common.previous', 'Previous')}
            </Button>
            <span className="text-muted-foreground">
              {historyPage} / {Math.ceil(campaigns.length / 10)}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={historyPage >= Math.ceil(campaigns.length / 10)}
              onClick={() => setHistoryPage((p) => p + 1)}
            >
              {t('common.next', 'Next')}
            </Button>
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        open={confirmBroadcast}
        onOpenChange={setConfirmBroadcast}
        title="Broadcast Push Notification"
        description={`Are you sure you want to broadcast this push notification to audience "${audience}"?`}
        confirmLabel="Broadcast Now"
        onConfirm={executeSendCampaign}
      />
    </div>
  );
}
