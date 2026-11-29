import { describe, expect, it } from 'vitest';
import { buildExplanation, hasSchedule, scheduleWords } from '@/lib/domain/explanation';
import { medicineSchema } from '@/lib/schemas';

const amoxicillin = medicineSchema.parse({
  name: 'Amoxicillin 500 mg',
  dose: '1 tablet',
  morning: true,
  noon: true,
  night: true,
  afterFood: true,
  days: '5',
});
const paracetamol = medicineSchema.parse({
  name: 'Paracetamol 650 mg',
  asNeeded: true,
  instructions: 'only if fever, not more than twice a day',
});

describe('medicine schedule', () => {
  it('reads the ticks as plain words', () => {
    expect(scheduleWords(amoxicillin)).toBe('in the morning, at noon and at night, after food, for 5 days');
    expect(scheduleWords(paracetamol)).toBe('only when needed');
  });

  it('keeps the dose and special instructions for the chart, and speaks the full schedule', () => {
    const { text, sections } = buildExplanation(
      { diagnosis: 'Acute tonsillitis', medicines: [amoxicillin, paracetamol], advice: '', warningSigns: [], followUpDate: '' },
      'Savitri',
    );
    expect(sections.medicines).toEqual([
      { name: 'Amoxicillin 500 mg', instructions: '1 tablet' },
      { name: 'Paracetamol 650 mg', instructions: 'only if fever, not more than twice a day' },
    ]);
    expect(text).toContain('Take Amoxicillin 500 mg, 1 tablet, in the morning, at noon and at night, after food, for 5 days.');
    expect(text).toContain('Take Paracetamol 650 mg, only when needed, only if fever, not more than twice a day.');
  });

  it('turns an older note (free-text timing) into instructions without inventing ticks', () => {
    const legacy = medicineSchema.parse({ name: 'Cetirizine 10 mg', dose: '1 tablet', timing: 'at night', duration: '5 days' });
    expect(legacy.instructions).toBe('at night, for 5 days');
    expect(hasSchedule(legacy)).toBe(false);
    expect(hasSchedule(amoxicillin)).toBe(true);
  });
});
