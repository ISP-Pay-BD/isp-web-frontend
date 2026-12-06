import { describe, expect, it } from 'vitest';
import {
  formatBps,
  formatDuration,
  sessionParams,
  timeOrNull,
  toChartPoints,
} from '@/features/admin/network-watch/utils';
import { alertSettingsBody, fraudSettingsBody } from '@/features/admin/network-watch/hooks/useNetworkWatch';
import { flagStatusTone, severityTone, type AlertSettings } from '@/features/admin/network-watch/types';

describe('network watch / formatting', () => {
  it('formats durations', () => {
    expect(formatDuration(-5)).toBe('0s');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(12 * 60 + 5)).toBe('12m');
    expect(formatDuration(3 * 3600 + 5 * 60)).toBe('3h 05m');
    expect(formatDuration(2 * 86400 + 4 * 3600)).toBe('2d 4h');
  });

  it('formats bit rates', () => {
    expect(formatBps(0)).toBe('0 bps');
    expect(formatBps(820)).toBe('820 bps');
    expect(formatBps(4_200_000)).toBe('4.2 Mbps');
    expect(formatBps(Number.NaN)).toBe('0 bps');
  });

  it('maps severity and status to badge tones', () => {
    expect(severityTone('high')).toBe('danger');
    expect(severityTone('medium')).toBe('warning');
    expect(severityTone('low')).toBe('info');
    expect(flagStatusTone('open')).toBe('warning');
    expect(flagStatusTone('blocked')).toBe('danger');
    expect(flagStatusTone('dismissed')).toBe('neutral');
  });

  it('keeps HH:MM from time inputs', () => {
    expect(timeOrNull('')).toBeNull();
    expect(timeOrNull('23:00:00')).toBe('23:00');
  });
});

describe('network watch / request bodies', () => {
  it('drops blank connection-log filters', () => {
    expect(
      sessionParams({ phone: ' 01712345678 ', mac: '', ip: '  ', from: '2026-12-01T10:00', to: '' }, 2, 50),
    ).toEqual({
      phone: '01712345678',
      mac: undefined,
      ip: undefined,
      from: '2026-12-01T10:00',
      to: undefined,
      page: 2,
      per_page: 50,
    });
  });

  it('sends alert settings in snake_case with empty phone as null', () => {
    const v: AlertSettings = {
      alertEnabled: true,
      thresholdMinutes: 10,
      watchSpots: true,
      watchAps: false,
      watchRouters: true,
      notifyInApp: true,
      notifySms: true,
      notifyPush: false,
      notifyOwner: true,
      alertPhone: '  ',
      quietEnabled: true,
      quietFrom: '23:00',
      quietTo: '',
      renotifyMinutes: 60,
      flapWindowMinutes: 15,
    };
    const body = alertSettingsBody(v);
    expect(body.alert_phone).toBeNull();
    expect(body.quiet_to).toBeNull();
    expect(body.quiet_from).toBe('23:00');
    expect(body.watch_aps).toBe(false);
    expect(body.threshold_minutes).toBe(10);
  });

  it('sends fraud thresholds in snake_case', () => {
    expect(
      fraudSettingsBody({
        fraudEnabled: true,
        fraudEnforce: false,
        fraudWindowMinutes: 60,
        maxOtpPerPhone: 5,
        maxOtpPerMac: 8,
        maxPhonesPerMac: 3,
        maxMacsPerPhone: 4,
        maxTrialsPerSpot: 10,
        maxPaymentFailures: 3,
      }),
    ).toMatchObject({ fraud_enforce: false, max_otp_per_phone: 5, max_payment_failures: 3 });
  });
});

describe('network watch / chart points', () => {
  it('maps bytesOut to download and bytesIn to upload', () => {
    const pts = toChartPoints([{ at: '2026-12-07T10:00:00', bytesIn: 10, bytesOut: 90 }]);
    expect(pts).toHaveLength(1);
    expect(pts[0].download).toBe(90);
    expect(pts[0].upload).toBe(10);
    expect(pts[0].time).toMatch(/\d\d:\d\d/);
  });
});
