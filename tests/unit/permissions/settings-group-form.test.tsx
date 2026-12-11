import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsGroupForm } from '@/features/admin/settings/components/SettingsGroupForm';
import type { SettingsGroup } from '@/features/admin/settings/types';
import { useAccessStore } from '@/stores/access-store';

const smtp: SettingsGroup = { group: 'smtp', label: 'SMTP', sections: [] };

const renderForm = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsGroupForm data={smtp} />
    </QueryClientProvider>,
  );

describe('SettingsGroupForm permission', () => {
  afterEach(() => useAccessStore.getState().reset());

  it('needs the edit code of its own group, not Settings.Edit', () => {
    useAccessStore.setState({ permissions: { 'Settings.Edit': true } });
    renderForm();
    expect(screen.queryByRole('button', { name: /save changes/i })).toBeNull();
  });

  it('shows save with SettingsSmtp.Edit', () => {
    useAccessStore.setState({ permissions: { 'SettingsSmtp.Edit': true } });
    renderForm();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeTruthy();
  });
});
