import { z } from 'zod';

const text = () => z.string().default('');
const flag = () => z.boolean().default(false);

// Notes written before the dose chart kept timing and duration as free text; carry them
// over as instructions so nothing the doctor approved is lost, without guessing ticks.
const fromFreeText = (m) => {
  if (!m || typeof m !== 'object' || m.instructions !== undefined || (!m.timing && !m.duration)) return m;
  return { ...m, instructions: [m.timing, m.duration && `for ${m.duration}`].filter(Boolean).join(', ') };
};

// One medicine as the doctor approves it. The ticks and days become the patient's dose chart.
export const medicineSchema = z.preprocess(
  fromFreeText,
  z.object({
    name: z.string(),
    dose: text(), // amount per intake, e.g. "1 tablet"
    morning: flag(),
    noon: flag(),
    evening: flag(),
    night: flag(),
    beforeFood: flag(),
    afterFood: flag(),
    asNeeded: flag(),
    days: text(), // number of days as digits, e.g. "5"
    instructions: text(), // anything else, e.g. "only if fever, not more than twice a day"
  }),
);

// A general measurement the doctor records: height, weight, BP, pulse, sugar, anything.
export const vitalSchema = z.object({
  name: z.string(),
  value: text(), // as said, e.g. "120/80" or "72"
  unit: text(), // e.g. "mmHg", "kg"; "" when the value carries none
});

export const noteSchema = z.object({
  diagnosis: text(),
  vitals: z.array(vitalSchema).default([]),
  icd10: z.array(z.string()).default([]),
  medicines: z.array(medicineSchema).default([]),
  advice: text(),
  warningSigns: z.array(z.string()).default([]),
  followUpDate: text(),
});

// What the AI returns for a note: the note plus a spoken follow-up interval in days,
// which the pipeline turns into followUpDate (see lib/domain/clinicDate.js).
export const noteAiSchema = noteSchema.extend({
  followUpInDays: z.union([z.string(), z.number()]).transform(String).default(''),
});

export const explainSchema = z.object({
  text: z.string().min(1),
  sections: z.object({
    diagnosis: text(),
    medicines: z.array(z.object({ name: z.string(), instructions: text() })).default([]),
    advice: text(),
    warningSigns: z.array(z.string()).default([]),
    followUp: text(),
  }),
});
export const answerSchema = z.object({ answered: z.boolean(), answer: z.string().optional() });
export const warningSchema = z.object({ warning: z.boolean(), reason: z.string().optional() });
export const diarySchema = z.object({
  summary: z.string(),
  flags: z.object({ missedDose: z.boolean().default(false), worsening: z.boolean().default(false) }),
});

export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });
export const newPatientSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().regex(/^\+?[0-9 ]{8,15}$/, 'Enter a valid phone number'),
  language: z.string().min(2),
  abhaNumber: z.string().trim().optional(),
  consent: z.literal(true, { message: 'Patient consent is required' }),
});
export const startConsultationSchema = z.object({ patientId: z.string().uuid() });
export const noteUpdateSchema = z.object({ note: noteSchema });
export const verifySchema = z.object({ digits: z.string().regex(/^\d+$/, 'Digits only') });
export const metricsRangeSchema = z.object({
  days: z.coerce.number().refine((n) => [7, 14, 30].includes(n), 'days must be 7, 14 or 30').default(14),
});
