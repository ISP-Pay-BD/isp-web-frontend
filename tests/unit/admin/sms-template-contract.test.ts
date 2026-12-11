import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const httpMocks = vi.hoisted(() => ({ post: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/api/client')>();
  return { ...mod, http: httpMocks };
});

import { useSaveSmsTemplate } from '@/features/admin/sms/hooks/use-sms';
import { mapTemplate } from '@/features/admin/sms/types';

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);

describe('SMS template contract (Rust SmsTemplate {name, body})', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads name/body and marks the tenant row editable', () => {
    expect(mapTemplate({ id: 3, tenant_id: 1, name: 'Due', body: 'Hi {name}', status: 'active' })).toMatchObject({
      id: '3',
      templateName: 'Due',
      messageBody: 'Hi {name}',
      editable: true,
      variables: ['name'],
    });
  });

  it('creates and updates with {name, body}', async () => {
    const { result } = renderHook(() => useSaveSmsTemplate(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ name: 'Due', body: 'Hi' });
      await result.current.mutateAsync({ id: '3', name: 'Due', body: 'Hi' });
    });
    expect(httpMocks.post).toHaveBeenCalledWith('/v1/sms/templates', { name: 'Due', body: 'Hi' });
    expect(httpMocks.put).toHaveBeenCalledWith('/v1/sms/templates/3', { name: 'Due', body: 'Hi' });
  });
});
