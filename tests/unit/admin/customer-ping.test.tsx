import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCustomerActions } from '@/features/admin/customers/hooks/use-customers';
import { http } from '@/lib/api/client';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/i18n/locale-context', () => {
  const t = (_key: string, fallback: string, vars: Record<string, unknown> = {}) =>
    fallback.replace(/\{(\w+)\}/g, (_, k) => String(vars[k]));
  return { useTranslations: () => t, useLocale: () => ({ t, locale: 'en' }) };
});
vi.mock('@/lib/api/client', async (original) => ({
  ...(await original<typeof import('@/lib/api/client')>()),
  http: { get: vi.fn() },
}));

const ping = async (result: Record<string, unknown>) => {
  vi.mocked(http.get).mockResolvedValue(result);
  const client = new QueryClient();
  const { result: hook } = renderHook(() => useCustomerActions(), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await act(() => hook.current.ping.mutateAsync('12'));
  await waitFor(() => expect(hook.current.ping.isSuccess).toBe(true));
};

describe('customer ping result', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reports latency and packets', async () => {
    await ping({ reachable: true, error: null, sent: 4, received: 3, loss_percent: 25, average_latency_ms: 12.4 });
    expect(toast.success).toHaveBeenCalledWith('Ping: 12 ms average, 3/4 received (25% loss)');
  });

  it('shows why a ping could not run instead of a success', async () => {
    await ping({ reachable: true, error: "'rahim' is not active or has no IP assigned", sent: 0, received: 0 });
    expect(toast.error).toHaveBeenCalledWith("'rahim' is not active or has no IP assigned");
    expect(toast.success).not.toHaveBeenCalled();
  });
});
