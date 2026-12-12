'use client';

import { useMemo } from 'react';
import { useTranslations } from '@/i18n/locale-context';
import { SettingsSectionForm, type FieldGroup } from './SettingsSectionForm';
import { SmsBalanceSection } from './SmsBalanceSection';

export function GeneralSettingsSection() {
  const t = useTranslations();
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: t('platform.systemSettings.general.title', 'General & Branding'),
        fields: [
          { key: 'app_name', label: t('platform.systemSettings.general.appName', 'App name') },
          { key: 'subtitle', label: t('platform.systemSettings.general.subtitle', 'Subtitle') },
          { key: 'support_phone', label: t('platform.systemSettings.general.phone', 'Support phone') },
          { key: 'support_email', label: t('platform.systemSettings.general.email', 'Support email') },
          { key: 'address', label: t('platform.systemSettings.general.address', 'Address'), wide: true },
          { key: 'logo_url', label: t('platform.systemSettings.general.logoUrl', 'Logo URL'), type: 'url' },
          { key: 'icon_url', label: t('platform.systemSettings.general.iconUrl', 'Icon URL'), type: 'url' },
        ],
      },
    ],
    [t],
  );
  return <SettingsSectionForm section="general" groups={groups} />;
}

export function SmtpSettingsSection() {
  const t = useTranslations();
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: t('platform.systemSettings.smtp.title', 'SMTP Mail Server'),
        fields: [
          { key: 'smtp_webmaster_email', label: t('platform.systemSettings.smtp.webmaster', 'Webmaster email') },
          { key: 'smtp_host', label: t('platform.systemSettings.smtp.host', 'SMTP host') },
          { key: 'smtp_username', label: t('platform.systemSettings.smtp.username', 'Username') },
          { key: 'smtp_password', label: t('platform.systemSettings.smtp.password', 'Password (leave blank to keep)'), type: 'secret' },
          { key: 'smtp_port', label: t('platform.systemSettings.smtp.port', 'Port'), type: 'number', fallback: '587' },
          {
            key: 'smtp_encryption',
            label: t('platform.systemSettings.smtp.encryption', 'Encryption'),
            type: 'select',
            options: { tls: 'TLS', ssl: 'SSL', none: 'None' },
            fallback: 'tls',
          },
        ],
      },
    ],
    [t],
  );
  return <SettingsSectionForm section="smtp" groups={groups} />;
}

export function EmailTemplatesSection() {
  const t = useTranslations();
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: t('platform.systemSettings.emailTpl.title', 'Email Templates'),
        fields: [
          { key: 'tpl_reset_request', label: t('platform.systemSettings.emailTpl.resetRequest', 'Password reset request'), type: 'textarea', wide: true },
          { key: 'tpl_reset_success', label: t('platform.systemSettings.emailTpl.resetSuccess', 'Password reset success'), type: 'textarea', wide: true },
          { key: 'tpl_ticket_answered', label: t('platform.systemSettings.emailTpl.ticketAnswered', 'Ticket answered'), type: 'textarea', wide: true },
          { key: 'tpl_ticket_updated', label: t('platform.systemSettings.emailTpl.ticketUpdated', 'Ticket updated'), type: 'textarea', wide: true },
          { key: 'tpl_expiry_warning', label: t('platform.systemSettings.emailTpl.expiryWarning', 'Expiry warning'), type: 'textarea', wide: true },
          { key: 'tpl_expired', label: t('platform.systemSettings.emailTpl.expired', 'Subscription expired'), type: 'textarea', wide: true },
        ],
      },
    ],
    [t],
  );
  return <SettingsSectionForm section="email_templates" groups={groups} />;
}

export function SmsGatewaySection() {
  const t = useTranslations();
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: t('platform.systemSettings.smsCfg.title', 'SMS & Voice Gateway'),
        fields: [
          {
            key: 'sms_default_gateway',
            label: t('platform.systemSettings.smsCfg.gateway', 'Default gateway'),
            type: 'select',
            options: { bulksmsbd: 'BulkSMSBD', sslwireless: 'SSL Wireless', greenweb: 'GreenWeb', mim: 'MiM SMS', custom: 'Custom' } as Record<string, string>,
            fallback: 'bulksmsbd',
          },
          { key: 'sms_sender_id', label: t('platform.systemSettings.smsCfg.senderId', 'Sender ID') },
          { key: 'sms_api_key', label: t('platform.systemSettings.smsCfg.apiKey', 'API key (leave blank to keep)'), type: 'secret' },
          {
            key: 'sms_voice_enabled',
            label: t('platform.systemSettings.smsCfg.voiceEnabled', 'Voice SMS enabled'),
            type: 'select',
            options: { '0': 'Disabled', '1': 'Enabled' } as Record<string, string>,
            fallback: '0',
          },
          { key: 'sms_voice_url', label: t('platform.systemSettings.smsCfg.voiceUrl', 'Voice gateway URL'), type: 'url', wide: true },
        ],
      },
    ],
    [t],
  );
  return (
    <div className="space-y-6">
      <SettingsSectionForm section="sms" groups={groups} />
      <SmsBalanceSection />
    </div>
  );
}

export function PaymentGatewaysSection() {
  const t = useTranslations();
  const boolOpts = useMemo(() => ({ '0': 'Disabled', '1': 'Enabled' }), []);
  const modeOpts = useMemo(() => ({ '0': 'Live', '1': 'Sandbox' }), []);
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: 'bKash',
        fields: [
          { key: 'bkash_enabled', label: 'Enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'bkash_sandbox', label: 'Mode', type: 'select', options: modeOpts, fallback: '0' },
          { key: 'bkash_app_key', label: 'App key' },
          { key: 'bkash_app_secret', label: 'App secret (blank = keep)', type: 'secret' },
          { key: 'bkash_charge', label: 'Service charge (%)', type: 'number', fallback: '0' },
        ],
      },
      {
        title: 'Nagad',
        fields: [
          { key: 'nagad_enabled', label: 'Enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'nagad_sandbox', label: 'Mode', type: 'select', options: modeOpts, fallback: '0' },
          { key: 'nagad_merchant_id', label: 'Merchant ID' },
          { key: 'nagad_key', label: 'Private key (blank = keep)', type: 'secret' },
        ],
      },
      {
        title: 'SSLCommerz',
        fields: [
          { key: 'sslcommerz_enabled', label: 'Enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'sslcommerz_sandbox', label: 'Mode', type: 'select', options: modeOpts, fallback: '0' },
          { key: 'sslcommerz_store_id', label: 'Store ID' },
          { key: 'sslcommerz_store_pass', label: 'Store password (blank = keep)', type: 'secret' },
        ],
      },
      {
        title: 'EPS / ShurjoPay / PayStation',
        fields: [
          { key: 'eps_enabled', label: 'EPS enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'eps_key', label: 'EPS secret (blank = keep)', type: 'secret' },
          { key: 'shurjopay_enabled', label: 'ShurjoPay enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'shurjopay_key', label: 'ShurjoPay key (blank = keep)', type: 'secret' },
          { key: 'paystation_enabled', label: 'PayStation enabled', type: 'select', options: boolOpts, fallback: '0' },
          { key: 'paystation_key', label: 'PayStation key (blank = keep)', type: 'secret' },
        ],
      },
    ],
    [t, boolOpts, modeOpts],
  );
  return <SettingsSectionForm section="payment" groups={groups} />;
}

export function RadiusSettingsSection() {
  const t = useTranslations();
  const groups: FieldGroup[] = useMemo(
    () => [
      {
        title: t('platform.systemSettings.radius.title', 'RADIUS Server'),
        fields: [
          {
            key: 'radius_enabled',
            label: t('platform.systemSettings.radius.enabled', 'Enable RADIUS'),
            type: 'select',
            options: { '0': 'Disabled', '1': 'Enabled' },
            fallback: '0',
          },
          { key: 'radius_server_ip', label: t('platform.systemSettings.radius.ip', 'Server IP / Host') },
          { key: 'radius_shared_secret', label: t('platform.systemSettings.radius.secret', 'Shared secret (blank = keep)'), type: 'secret' },
        ],
      },
    ],
    [t],
  );
  return <SettingsSectionForm section="radius" groups={groups} />;
}
