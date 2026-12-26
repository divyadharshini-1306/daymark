import { describe, expect, it } from 'vitest';
import {
  formatDateKey,
  getDaysInMonth,
  getMonthDayNumbers,
  isFutureDateKey,
  isLeapYear,
} from './dateUtils';

describe('dateUtils — month length and leap years', () => {
  it('identifies leap years correctly', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2026)).toBe(false);
  });

  it('returns accurate day counts for 28, 29, 30, and 31 day months', () => {
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, 12)).toBe(31);
  });

  it('builds sequential day arrays for a month', () => {
    const feb2024 = getMonthDayNumbers(2024, 2);
    expect(feb2024).toHaveLength(29);
    expect(feb2024[0]).toBe(1);
    expect(feb2024[28]).toBe(29);
  });

  it('detects future date keys relative to today', () => {
    const fixedToday = new Date(2026, 11, 21); // Dec 21, 2026
    expect(formatDateKey(2026, 12, 21)).toBe('2026-12-21');
    expect(isFutureDateKey('2026-12-22', fixedToday)).toBe(true);
    expect(isFutureDateKey('2026-12-21', fixedToday)).toBe(false);
    expect(isFutureDateKey('2026-12-20', fixedToday)).toBe(false);
  });
});
