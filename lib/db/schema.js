import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const at = (name) => timestamp(name, { withTimezone: true });
const createdAt = () => at('created_at').notNull().defaultNow();

export const doctors = pgTable('doctors', {
  id: id(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

export const patients = pgTable('patients', {
  id: id(),
  doctorId: uuid('doctor_id').notNull().references(() => doctors.id),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  language: text('language').notNull().default('en'),
  abhaNumber: text('abha_number'),
  consentAt: at('consent_at'),
  createdAt: createdAt(),
});

export const consultations = pgTable('consultations', {
  id: id(),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  doctorId: uuid('doctor_id').notNull().references(() => doctors.id),
  audioRef: text('audio_ref'),
  audioMime: text('audio_mime'),
  transcript: text('transcript'),
  draftNote: jsonb('draft_note'),
  approvedNote: jsonb('approved_note'),
  status: text('status').notNull().default('draft'),
  processing: text('processing').notNull().default('awaiting_audio'),
  lastError: text('last_error'),
  aiNotice: text('ai_notice'),
  approvedAt: at('approved_at'),
  sentAt: at('sent_at'),
  linkToken: text('link_token').notNull().unique(),
  phoneFailCount: integer('phone_fail_count').notNull().default(0),
  lockedAt: at('locked_at'),
  createdAt: createdAt(),
});

export const explanations = pgTable('explanations', {
  id: id(),
  consultationId: uuid('consultation_id').notNull().references(() => consultations.id),
  language: text('language').notNull(),
  text: text('text').notNull(),
  sections: jsonb('sections'),
  audioRef: text('audio_ref'),
  approvedAt: at('approved_at').notNull(),
  createdAt: createdAt(),
});

export const questions = pgTable('questions', {
  id: id(),
  consultationId: uuid('consultation_id').notNull().references(() => consultations.id),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  audioRef: text('audio_ref'),
  text: text('text').notNull(),
  outcome: text('outcome').notNull(),
  answerText: text('answer_text'),
  answerAudioRef: text('answer_audio_ref'),
  seenByDoctorAt: at('seen_by_doctor_at'),
  createdAt: createdAt(),
});

export const diaryEntries = pgTable('diary_entries', {
  id: id(),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  audioRef: text('audio_ref'),
  transcript: text('transcript').notNull(),
  summary: text('summary'),
  flags: jsonb('flags').notNull().default({}),
  isWarning: boolean('is_warning').notNull().default(false),
  createdAt: createdAt(),
});

export const alerts = pgTable('alerts', {
  id: id(),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  source: text('source').notNull(),
  sourceId: uuid('source_id').notNull(),
  reason: text('reason').notNull(),
  acknowledgedAt: at('acknowledged_at'),
  createdAt: createdAt(),
});
