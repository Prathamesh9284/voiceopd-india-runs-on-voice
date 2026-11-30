import { describe, expect, it } from 'vitest';
import { matchesPatient, prefillFromSearch } from '@/lib/domain/patientSearch';

const savitri = { name: 'Savitri Sharma', phone: '+91 98765 43210' };

describe('matchesPatient', () => {
  it('finds by name, case-insensitive', () => {
    expect(matchesPatient(savitri, 'savitri')).toBe(true);
  });

  it('finds by number however it is typed', () => {
    for (const q of ['9876543210', '98765 43210', '+919876543210', '98765-4', '43210']) expect(matchesPatient(savitri, q)).toBe(true);
    expect(matchesPatient(savitri, '9123456789')).toBe(false);
  });

  it('keeps matching as the doctor types, a little at a time', () => {
    for (const q of ['s', 'sav', 'savitri sh', 'sav sha', 'SHARMA', '9', '98', '+9', '+91', '+91 9', '+91 98765', '0091 98765']) {
      expect(matchesPatient(savitri, q), q).toBe(true);
    }
    expect(matchesPatient(savitri, 'sav kumar')).toBe(false);
    expect(matchesPatient(savitri, '+91 91')).toBe(false);
  });

  it('shows everyone for an empty search', () => {
    expect(matchesPatient(savitri, '  ')).toBe(true);
  });
});

describe('prefillFromSearch', () => {
  it('puts a number into phone and anything else into name', () => {
    expect(prefillFromSearch(' +91 98765 43210 ')).toEqual({ phone: '+91 98765 43210' });
    expect(prefillFromSearch('Ravi Kumar')).toEqual({ name: 'Ravi Kumar' });
  });
});
