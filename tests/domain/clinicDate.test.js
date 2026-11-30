import { describe, expect, it } from 'vitest';
import { addDays, clinicToday, resolveFollowUp } from '@/lib/domain/clinicDate';
import { noteSchema } from '@/lib/schemas';

describe('clinicToday', () => {
  it('uses the clinic day, not UTC, just after midnight in India', () => {
    // 00:30 IST on 1 Dec is still 30 Nov in UTC.
    const now = new Date('2026-11-30T19:00:00Z');
    expect(clinicToday(now, 'Asia/Kolkata')).toEqual({ date: '2026-12-01', weekday: 'Tuesday' });
    expect(clinicToday(now, 'UTC')).toEqual({ date: '2026-11-30', weekday: 'Monday' });
  });
});

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-11-30', 2)).toBe('2026-12-02');
    expect(addDays('2026-12-30', 7)).toBe('2027-01-06');
  });
});

describe('resolveFollowUp', () => {
  const note = { diagnosis: 'Viral fever', followUpDate: '' };

  it('turns a spoken interval into a date and drops the interval', () => {
    expect(resolveFollowUp({ ...note, followUpInDays: '2' }, '2026-11-30')).toEqual({ ...note, followUpDate: '2026-12-02' });
  });

  it('keeps an exact date when no interval was given', () => {
    expect(resolveFollowUp({ ...note, followUpDate: '2026-12-15', followUpInDays: '' }, '2026-11-30')).toEqual({
      ...note,
      followUpDate: '2026-12-15',
    });
  });

  it('ignores anything that is not a day count', () => {
    expect(resolveFollowUp({ ...note, followUpInDays: 'two' }, '2026-11-30')).toEqual(note);
  });
});

describe('note vitals', () => {
  it('are optional and default to none', () => {
    expect(noteSchema.parse({}).vitals).toEqual([]);
  });

  it('keep any measurement the doctor records', () => {
    const vitals = [{ name: 'Head circumference', value: '45' }];
    expect(noteSchema.parse({ vitals }).vitals).toEqual([{ name: 'Head circumference', value: '45', unit: '' }]);
  });
});
