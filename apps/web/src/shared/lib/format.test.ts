import { describe, expect, it } from 'vitest';
import { formatDate, formatMonth, todayIso } from './format';

describe('formatDate', () => {
  it('formats a calendar date in French without shifting the day', () => {
    expect(formatDate('2026-03-12')).toBe('12 mars 2026');
    expect(formatDate('2026-01-01')).toBe('1 janvier 2026');
  });

  it('returns an empty string for missing values', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate(undefined)).toBe('');
    expect(formatDate('')).toBe('');
  });
});

describe('formatMonth', () => {
  it('turns a month key into MM/YYYY', () => {
    expect(formatMonth('2026-03')).toBe('03/2026');
  });
});

describe('todayIso', () => {
  it('returns a YYYY-MM-DD string', () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
