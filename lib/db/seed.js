import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { plainExplanation } from '@/lib/domain/explanation';
import { DEMO } from '@/seed/demo-data';
import { alerts, consultations, diaryEntries, doctors, explanations, patients, questions } from './schema';

// Loads demo data only into an empty database, so real data is never touched.
export async function seedIfEmpty(db) {
  const [{ value }] = await db.select({ value: count() }).from(doctors);
  if (value > 0) return;

  const [doctor] = await db
    .insert(doctors)
    .values({ name: DEMO.doctor.name, email: DEMO.doctor.email, passwordHash: bcrypt.hashSync(DEMO.doctor.password, 10) })
    .returning();

  const byKey = {};
  for (const p of DEMO.patients) {
    const [row] = await db
      .insert(patients)
      .values({ doctorId: doctor.id, name: p.name, phone: p.phone, language: p.language, abhaNumber: p.abhaNumber || null, consentAt: new Date() })
      .returning();
    byKey[p.key] = row;
  }

  await db.insert(consultations).values({
    patientId: byKey.fever.id,
    doctorId: doctor.id,
    transcript: DEMO.feverTranscript,
    draftNote: DEMO.feverNote(),
    status: 'draft',
    processing: 'ready',
    linkToken: `demo-draft-${doctor.id.slice(0, 8)}`,
  });

  const approvedAt = new Date();
  const note = DEMO.diabetesNote();
  const [approved] = await db
    .insert(consultations)
    .values({
      patientId: byKey.diabetes.id,
      doctorId: doctor.id,
      transcript: DEMO.diabetesTranscript,
      draftNote: note,
      approvedNote: note,
      status: 'sent',
      processing: 'ready',
      approvedAt,
      sentAt: approvedAt,
      linkToken: DEMO.patientLinkToken,
    })
    .returning();

  await db.insert(explanations).values({
    consultationId: approved.id,
    language: byKey.diabetes.language,
    text: plainExplanation(note, byKey.diabetes.name),
    approvedAt,
  });

  for (const entry of DEMO.diary) {
    await db.insert(diaryEntries).values({ patientId: byKey.diabetes.id, ...entry });
  }

  const [question] = await db
    .insert(questions)
    .values({
      consultationId: approved.id,
      patientId: byKey.diabetes.id,
      text: DEMO.pendingQuestion,
      outcome: 'saved',
      answerText: 'Saved for your doctor.',
    })
    .returning();

  await db.insert(alerts).values({
    patientId: byKey.diabetes.id,
    source: 'question',
    sourceId: question.id,
    reason: 'Demo alert: patient asked about diet beyond the note.',
  });
}
