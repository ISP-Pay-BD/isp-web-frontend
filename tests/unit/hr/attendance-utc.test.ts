import { describe, expect, it } from 'vitest';
import { mapAttendance } from '@/features/admin/hr/attendance/hooks/use-attendance';
import { mapAttendanceRow } from '@/features/employee/shared/lib/mappers';
import { localToUtc, utcToLocal } from '@/lib/format';

// Time-zone independent: the expected wall clock is derived from the same instant.
const at = new Date(Date.UTC(2026, 11, 1, 20, 30, 0));
const pad = (n: number) => String(n).padStart(2, '0');
const localDay = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
const localStamp = `${localDay} ${pad(at.getHours())}:${pad(at.getMinutes())}:00`;

describe('attendance times are UTC without an offset', () => {
  it('reads them as UTC and shows browser-local time', () => {
    expect(utcToLocal('2026-12-01T20:30:00')).toBe(localStamp);
    expect(utcToLocal('2026-12-01 20:30:00')).toBe(localStamp);
    expect(utcToLocal('')).toBe('');
    expect(utcToLocal('2026-12-01')).toBe('2026-12-01');
  });

  it('sends an edited local time back as UTC', () => {
    expect(localToUtc(localStamp)).toBe('2026-12-01 20:30:00');
    expect(localToUtc('')).toBe('');
  });

  it('converts admin and employee rows, with the local day', () => {
    const raw = { id: 1, date: '2026-12-01', check_in: '2026-12-01T20:30:00', check_out: '' };
    for (const row of [mapAttendance(raw), mapAttendanceRow(raw)]) {
      expect(row.checkIn).toBe(localStamp);
      expect(row.checkOut).toBe('');
      expect(row.date).toBe(localDay);
    }
  });
});
