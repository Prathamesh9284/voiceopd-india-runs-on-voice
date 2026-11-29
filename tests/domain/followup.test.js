import { describe, expect, it } from 'vitest';
import { followUpStatus } from '@/lib/domain/followup';

const TODAY = '2026-11-29';

describe('followUpStatus', () => {
  it('returns null for empty or missing dates', () => {
    expect(followUpStatus('', TODAY)).toBeNull();
    expect(followUpStatus(null, TODAY)).toBeNull();
    expect(followUpStatus(undefined, TODAY)).toBeNull();
  });
  it('flags past dates as overdue', () => {
    expect(followUpStatus('2026-11-28', TODAY)).toBe('overdue');
  });
  it('flags the same day as today', () => {
    expect(followUpStatus('2026-11-29', TODAY)).toBe('today');
  });
  it('flags future dates as upcoming', () => {
    expect(followUpStatus('2026-12-02', TODAY)).toBe('upcoming');
  });
});
