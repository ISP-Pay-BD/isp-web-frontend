import { describe, expect, it } from 'vitest';
import {
  feesBody,
  feesError,
  heatColor,
  hourRange,
  intensity,
  isoDate,
  lastDays,
  locatedSpots,
  monthChoices,
  monthLabel,
  peakCell,
  recentMonths,
  signedTaka,
  statusColor,
  STATUS_COLORS,
  taka,
  type MapSpot,
} from '@/features/admin/guest-reports/types';
import { heatmapQuery, pnlQuery } from '@/features/admin/guest-reports/hooks/useGuestReports';
import { statementPdfUrl } from '@/features/customer/guest-wifi/hooks/useOwnerStatements';
import bn from '@/i18n/messages/bn/guest-reports.json';

const spot = (over: Partial<MapSpot>): MapSpot => ({
  id: 1,
  code: 'AB12',
  name: 'Tea stall',
  status: 'active',
  ownerCustomerId: null,
  ownerName: null,
  address: null,
  latitude: 23.8,
  longitude: 90.4,
  sharingEnabled: true,
  guestsOnline: 0,
  sessionsOpen: 0,
  passes30d: 0,
  sales30dCents: 0,
  lastSeenAt: null,
  ...over,
});

describe('spot map', () => {
  it('colours markers by status', () => {
    expect(statusColor('active')).toBe(STATUS_COLORS.active);
    expect(statusColor('offline')).toBe(STATUS_COLORS.offline);
    expect(statusColor('weird')).toBe(STATUS_COLORS.disabled);
  });

  it('keeps only spots with a usable location', () => {
    const list = [
      spot({ id: 1 }),
      spot({ id: 2, latitude: null }),
      spot({ id: 3, latitude: 0, longitude: 0 }),
      spot({ id: 4, latitude: 95 }),
    ];
    expect(locatedSpots(list).map((s) => s.id)).toEqual([1]);
  });
});

describe('dates', () => {
  it('builds ranges and months', () => {
    const today = new Date(2026, 11, 6);
    expect(isoDate(today)).toBe('2026-12-06');
    expect(lastDays(30, today)).toEqual(['2026-11-07', '2026-12-06']);
    expect(recentMonths(3, new Date(2026, 0, 15))).toEqual(['2026-01', '2025-12', '2025-11']);
    expect(monthLabel('2026-11')).toBe('Nov 2026');
    expect(monthLabel('bad')).toBe('bad');
  });

  it('offers recent and active months once, newest first', () => {
    const m = monthChoices(['2026-12', '2024-05'], new Date(2026, 11, 6));
    expect(m[0]).toBe('2026-12');
    expect(m.at(-1)).toBe('2024-05');
    expect(new Set(m).size).toBe(m.length);
    expect(m).toHaveLength(13);
  });
});

describe('heatmap', () => {
  it('scales colour by the busiest cell', () => {
    expect(intensity(0, 10)).toBe(0);
    expect(intensity(5, 10)).toBe(0.5);
    expect(intensity(20, 10)).toBe(1);
    expect(intensity(3, 0)).toBe(0);
    expect(heatColor(0, 10)).toBe('transparent');
    expect(heatColor(10, 10)).toBe('rgba(13, 148, 136, 1.00)');
  });

  it('finds the peak cell and formats hours', () => {
    const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    expect(peakCell(grid)).toBeNull();
    grid[4][20] = 9;
    grid[1][3] = 2;
    expect(peakCell(grid)).toEqual({ day: 4, hour: 20, value: 9 });
    expect(hourRange(7)).toBe('07:00–08:00');
    expect(hourRange(23)).toBe('23:00–00:00');
  });

  it('sends only set filters', () => {
    expect(heatmapQuery({ from: '2026-12-01', to: '2026-12-06' })).toEqual({ from: '2026-12-01', to: '2026-12-06' });
    expect(heatmapQuery({ from: '', to: '', spotId: 4 })).toEqual({ spot_id: 4 });
  });
});

describe('profit and loss', () => {
  it('passes sort and export format to the API', () => {
    const p = { from: '2026-11-01', to: '2026-11-30', sort: 'net' as const, dir: 'asc' as const };
    expect(pnlQuery(p)).toEqual({ from: '2026-11-01', to: '2026-11-30', sort: 'net', dir: 'asc' });
    expect(pnlQuery(p, 'xlsx').format).toBe('xlsx');
  });

  it('validates and builds the gateway fee body', () => {
    expect(feesError([{ method: 'bkash', feePercent: '1.85' }])).toBeNull();
    expect(feesError([{ method: 'b kash', feePercent: '1' }])).toBe('method');
    expect(feesError([{ method: 'bkash', feePercent: '101' }])).toBe('percent');
    expect(feesError([{ method: 'bkash', feePercent: '' }])).toBe('percent');
    expect(feesError([{ method: 'bkash', feePercent: 1 }, { method: 'BKASH', feePercent: 2 }])).toBe('duplicate');
    expect(feesError([{ method: '', feePercent: 'x' }])).toBeNull();
    expect(feesBody([{ method: ' BKash ', feePercent: '1.5' }, { method: '', feePercent: '3' }])).toEqual({
      fees: [{ method: 'bkash', fee_percent: 1.5 }],
    });
  });
});

describe('statements', () => {
  it('formats signed money and the PDF url', () => {
    expect(signedTaka(-3000, taka)).toBe('−৳30');
    expect(signedTaka(4000, taka)).toBe('+৳40');
    expect(signedTaka(0, taka)).toBe('৳0');
    expect(statementPdfUrl('2026-11')).toBe('/v1/portal/guest-wifi/statements/2026-11/pdf');
  });
});

describe('Bangla messages', () => {
  it('has the report sections', () => {
    expect(bn.admin.guestReports.nav.map).toBeTruthy();
    expect(bn.admin.guestReports.heatmap.cell).toContain('{count}');
    expect(bn.customer.guestReports.line).toContain('{earned}');
    expect(bn.admin.guestWifi.nav.reports).toBeTruthy();
  });
});
