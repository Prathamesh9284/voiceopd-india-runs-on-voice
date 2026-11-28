// Plain SQL so the same migrations run on Supabase, the Docker Postgres and PGlite.
// Append new migrations; never edit an applied one.
export const MIGRATIONS = [
  {
    id: '001_init',
    sql: `
create table if not exists doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references doctors(id),
  name text not null,
  phone text not null,
  language text not null default 'en',
  abha_number text,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id),
  doctor_id uuid not null references doctors(id),
  audio_ref text,
  audio_mime text,
  transcript text,
  draft_note jsonb,
  approved_note jsonb,
  status text not null default 'draft',
  processing text not null default 'awaiting_audio',
  last_error text,
  ai_notice text,
  approved_at timestamptz,
  sent_at timestamptz,
  link_token text not null unique,
  phone_fail_count integer not null default 0,
  locked_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists explanations (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references consultations(id),
  language text not null,
  text text not null,
  audio_ref text,
  approved_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references consultations(id),
  patient_id uuid not null references patients(id),
  audio_ref text,
  text text not null,
  outcome text not null,
  answer_text text,
  answer_audio_ref text,
  seen_by_doctor_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists diary_entries (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id),
  audio_ref text,
  transcript text not null,
  summary text,
  flags jsonb not null default '{}'::jsonb,
  is_warning boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id),
  source text not null,
  source_id uuid not null,
  reason text not null,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);`,
  },
  {
    id: '002_explanation_sections',
    sql: 'alter table explanations add column if not exists sections jsonb;',
  },
];
