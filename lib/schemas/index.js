import { z } from 'zod';

const text = () => z.string().default('');

export const medicineSchema = z.object({ name: z.string(), dose: text(), timing: text(), duration: text() });

export const noteSchema = z.object({
  diagnosis: text(),
  icd10: z.array(z.string()).default([]),
  medicines: z.array(medicineSchema).default([]),
  advice: text(),
  warningSigns: z.array(z.string()).default([]),
  followUpDate: text(),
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
export const explainLangSchema = z.object({ language: z.string().min(2) });
export const metricsRangeSchema = z.object({
  days: z.coerce.number().refine((n) => [7, 14, 30].includes(n), 'days must be 7, 14 or 30').default(14),
});
