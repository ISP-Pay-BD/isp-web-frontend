import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SecretDialog } from '@/features/admin/guest-wifi/components/SecretDialog';
import { SmsDevicesPage } from '@/features/admin/payment-gateways/pages/SmsDevicesPage';
import { http } from '@/lib/api/client';
import { permissionForPath } from '@/lib/permissions/route-permissions';
import { useAccessStore } from '@/stores/access-store';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/billing/sms-devices' }));
vi.mock('@/i18n/locale-context', () => {
  const t = (_key: string, fallback: string) => fallback;
  return { useTranslations: () => t, useLocale: () => ({ t, te: (m: string) => m, locale: 'en' }) };
});
vi.mock('@/lib/api/client', async (original) => ({
  ...(await original<typeof import('@/lib/api/client')>()),
  http: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SmsDevicesPage />
    </QueryClientProvider>,
  );

describe('SMS relay devices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAccessStore.setState({ portal: 'admin', permissions: { 'Gateways.Configure': true } });
    vi.mocked(http.get).mockResolvedValue({ items: [{ id: 3, device_key: 'sms_abc', label: 'Shop phone', status: 'active' }] });
  });
  afterEach(() => {
    cleanup();
    useAccessStore.getState().reset();
  });

  it('needs Gateways.Configure to open', () => {
    expect(permissionForPath('/admin/billing/sms-devices')).toBe('Gateways.Configure');
  });

  it('lists devices, shows a new secret once and revokes', async () => {
    vi.mocked(http.post).mockResolvedValue({ id: 4, device_key: 'sms_new', secret: 'topsecret' });
    renderPage();
    expect(await screen.findByText('Shop phone')).toBeTruthy();
    expect(vi.mocked(http.get).mock.calls[0][0]).toBe('/v1/reseller/billing/sms-devices');

    fireEvent.click(screen.getByRole('button', { name: 'Add device' }));
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: ' Counter ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('topsecret')).toBeTruthy();
    expect(http.post).toHaveBeenCalledWith('/v1/reseller/billing/sms-devices', { label: 'Counter' });
    fireEvent.click(screen.getByRole('button', { name: 'I saved it' }));
    await waitFor(() => expect(screen.queryByText('topsecret')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Revoke' }));
    fireEvent.click(screen.getByRole('button', { name: 'Revoke' }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith('/v1/reseller/billing/sms-devices/3'));
  });

  it('does not call the ISP-level API for a POP login', () => {
    useAccessStore.setState({ scope: { type: 'pop_subtree', pop_id: 3 } });
    renderPage();
    expect(screen.getByText('SMS relay devices are managed by the ISP')).toBeTruthy();
    expect(http.get).not.toHaveBeenCalled();
  });
});

describe('MikroTik install secret', () => {
  afterEach(cleanup);
  const dialog = (deviceKind: 'mikrotik' | 'openwrt') =>
    render(<SecretDialog open onOpenChange={() => {}} token="t" spotCode="C" deviceKind={deviceKind} />);

  it('tells older RouterOS to upload cacert.pem, on MikroTik only', () => {
    dialog('mikrotik');
    expect(screen.getByText(/upload https:\/\/curl\.se\/ca\/cacert\.pem/)).toBeTruthy();
    cleanup();
    dialog('openwrt');
    expect(screen.queryByText(/cacert\.pem/)).toBeNull();
  });
});
