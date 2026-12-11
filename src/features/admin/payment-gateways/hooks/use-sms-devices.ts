'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from '@/i18n/locale-context';
import { http } from '@/lib/api/client';
import { utcToLocal } from '@/lib/format';

export interface SmsDevice {
  id: number;
  deviceKey: string;
  label: string;
  status: 'active' | 'revoked';
  lastUsedAt: string;
  createdAt: string;
}

/** The signing secret: returned by the create call only, never again. */
export interface NewSmsDevice {
  deviceKey: string;
  secret: string;
}

type Raw = Record<string, unknown>;

const URL = '/v1/reseller/billing/sms-devices';
const KEY = ['admin', 'sms-devices'] as const;

export const smsDevicesApi = {
  /** Timestamps arrive as UTC without an offset. */
  list: async (signal?: AbortSignal): Promise<SmsDevice[]> => {
    const raw = await http.get<{ items?: Raw[] }>(URL, undefined, signal);
    return (raw?.items ?? []).map((d) => ({
      id: Number(d.id),
      deviceKey: String(d.device_key ?? ''),
      label: String(d.label ?? ''),
      status: d.status === 'active' ? 'active' : 'revoked',
      lastUsedAt: utcToLocal(String(d.last_used_at ?? '')),
      createdAt: utcToLocal(String(d.created_at ?? '')),
    }));
  },
  create: async (label: string): Promise<NewSmsDevice> => {
    const raw = await http.post<Raw>(URL, label.trim() ? { label: label.trim() } : {});
    return { deviceKey: String(raw.device_key ?? ''), secret: String(raw.secret ?? '') };
  },
  revoke: (id: number) => http.delete(`${URL}/${id}`),
};

export function useSmsDevices(enabled: boolean) {
  return useQuery({ queryKey: KEY, queryFn: ({ signal }) => smsDevicesApi.list(signal), enabled });
}

export function useSmsDeviceActions() {
  const t = useTranslations();
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    create: useMutation({ mutationFn: smsDevicesApi.create, onSuccess: refresh }),
    revoke: useMutation({
      mutationFn: smsDevicesApi.revoke,
      onSuccess: () => {
        refresh();
        toast.success(t('admin.smsDevices.revoked', 'Device revoked'));
      },
    }),
  };
}
