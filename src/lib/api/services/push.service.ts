import { http } from '../client';

export interface DeviceTokenPayload {
  token: string;
  device_type?: string;
  app_version?: string;
}

export interface PushStatus {
  total_devices: number;
  android_devices: number;
  ios_devices: number;
  web_devices: number;
  active_tenants: number;
}

export interface PushRecipientCount {
  audience: string;
  count: number;
}

export interface PushTenant {
  tenant_id: number;
  company_name: string;
  device_count: number;
}

export interface PushCampaign {
  id: number;
  admin_id: number;
  title: string;
  body: string;
  image_url: string | null;
  action_url: string | null;
  audience_type: string;
  tenant_id: number | null;
  data_payload: string | null;
  total_targets: number;
  successful_deliveries: number;
  failed_deliveries: number;
  status: string;
  sent_at: string | null;
  created_at: string | null;
}

export interface CreateCampaignPayload {
  title: string;
  body: string;
  audience_type?: 'all' | 'customers' | 'resellers' | 'employees' | 'tenant';
  tenant_id?: number;
  target_user_ids?: number[];
  image_url?: string;
  action_url?: string;
  data?: Record<string, unknown>;
}

export interface TestPushPayload {
  title: string;
  body: string;
}

export const pushService = {
  // ── Device Token Registration ──────────────────────────────────────────
  registerToken: async (payload: DeviceTokenPayload): Promise<{ success: boolean; message: string }> => {
    return await http.post<{ success: boolean; message: string }>('/v1/devices/push-token', {
      token: payload.token,
      platform: payload.device_type,
      app_version: payload.app_version,
    });
  },

  unregisterToken: async (token: string): Promise<{ success: boolean; message: string }> => {
    return await http.delete<{ success: boolean; message: string }>('/v1/devices/push-token', undefined, { token });
  },

  // ── Admin Push Management ──────────────────────────────────────────────
  getStatus: async (signal?: AbortSignal): Promise<PushStatus> => {
    return await http.get<PushStatus>('/v1/push/status', undefined, signal);
  },

  getRecipients: async (audience?: string, signal?: AbortSignal): Promise<PushRecipientCount> => {
    return await http.get<PushRecipientCount>('/v1/push/recipients', audience ? { audience } : undefined, signal);
  },

  getTenants: async (signal?: AbortSignal): Promise<PushTenant[]> => {
    return await http.get<PushTenant[]>('/v1/push/tenants', undefined, signal);
  },

  getCampaigns: async (page = 1, limit = 20, signal?: AbortSignal): Promise<PushCampaign[]> => {
    return await http.get<PushCampaign[]>('/v1/push/campaigns', { page, limit }, signal);
  },

  getCampaign: async (id: number | string, signal?: AbortSignal): Promise<PushCampaign> => {
    return await http.get<PushCampaign>(`/v1/push/campaigns/${id}`, undefined, signal);
  },

  sendCampaign: async (payload: CreateCampaignPayload): Promise<PushCampaign> => {
    const target_roles =
      payload.audience_type && payload.audience_type !== 'all' && payload.audience_type !== 'tenant'
        ? [payload.audience_type]
        : undefined;
    return await http.post<PushCampaign>('/v1/push/campaigns', {
      ...payload,
      target_roles,
    });
  },

  sendTestPush: async (payload: TestPushPayload): Promise<{ success: boolean; message: string }> => {
    return await http.post<{ success: boolean; message: string }>('/v1/push/test', payload);
  },
};
