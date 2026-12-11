import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CorporateQueuesPage } from '@/features/admin/corporate/pages/CorporateQueuesPage';
import { CustomerKycPage } from '@/features/admin/isp-ops/pages/CustomerKycPage';
import { useAccessStore } from '@/stores/access-store';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: '7' }) }));
vi.mock('@/i18n/locale-context', () => {
  const t = (_key: string, fallback: string) => fallback;
  return { useTranslations: () => t, useLocale: () => ({ t, te: (m: string) => m, locale: 'en' }) };
});

describe('pages the backend refuses', () => {
  afterEach(() => {
    cleanup();
    useAccessStore.getState().reset();
  });

  it('does not open the KYC vault for an employee login', () => {
    useAccessStore.setState({ portal: 'employee' });
    render(<CustomerKycPage />);
    expect(screen.getByText('KYC documents are not available to employee accounts')).toBeTruthy();
  });

  it('does not open corporate queues for a POP-bound login', () => {
    useAccessStore.setState({ scope: { type: 'pop_subtree', pop_id: 3 } });
    render(<CorporateQueuesPage />);
    expect(screen.getByText('Corporate queues are managed by the ISP')).toBeTruthy();
  });
});
