import { describe, expect, it } from 'vitest';
import { cleanText, mapLegacyObservation, parseLegacyDate } from '../src/legacy/transform';

describe('parseLegacyDate', () => {
  it('passes ISO dates through', () => {
    expect(parseLegacyDate('2023-01-05')).toEqual({ value: '2023-01-05', ambiguous: false });
  });

  it('reads spreadsheet dates as m/d/yyyy', () => {
    expect(parseLegacyDate('1/16/2023')).toEqual({ value: '2023-01-16', ambiguous: false });
    expect(parseLegacyDate('12/1/2023')).toEqual({ value: '2023-12-01', ambiguous: true });
  });

  it('flags dates where day and month are both <= 12 as ambiguous', () => {
    expect(parseLegacyDate('1/9/2023')).toEqual({ value: '2023-01-09', ambiguous: true });
  });

  it('falls back to d/m/yyyy only when the first part cannot be a month', () => {
    expect(parseLegacyDate('25/3/2023')).toEqual({ value: '2023-03-25', ambiguous: false });
  });

  it('rejects impossible and unreadable dates instead of guessing', () => {
    expect(parseLegacyDate('2/30/2023').value).toBeNull();
    expect(parseLegacyDate('2023-13-01').value).toBeNull();
    expect(parseLegacyDate('not a date').value).toBeNull();
  });

  it('treats empty values as no date', () => {
    expect(parseLegacyDate(null)).toEqual({ value: null, ambiguous: false });
    expect(parseLegacyDate('   ')).toEqual({ value: null, ambiguous: false });
  });
});

describe('mapLegacyObservation', () => {
  it('turns the old markers into a status and drops the marker text', () => {
    expect(mapLegacyObservation('Visé')).toEqual({
      status: 'approved',
      observation: null,
      unrecognized: null,
    });
    expect(mapLegacyObservation('Rejeté')).toEqual({
      status: 'rejected',
      observation: null,
      unrecognized: null,
    });
  });

  it('keeps no decision as pending', () => {
    expect(mapLegacyObservation(null).status).toBe('pending');
    expect(mapLegacyObservation('  ').status).toBe('pending');
  });

  it('keeps unknown text as a note and reports it', () => {
    expect(mapLegacyObservation('À revoir')).toEqual({
      status: 'pending',
      observation: 'À revoir',
      unrecognized: 'À revoir',
    });
  });
});

describe('cleanText', () => {
  it('trims and turns blanks into null', () => {
    expect(cleanText('  MEF ')).toBe('MEF');
    expect(cleanText('')).toBeNull();
    expect(cleanText(null)).toBeNull();
  });
});
