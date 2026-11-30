import bcrypt from 'bcryptjs';
import { count } from 'drizzle-orm';
import { buildExplanation } from '@/lib/domain/explanation';
import { DEMO } from '@/seed/demo-data';
import { alerts, consultations, diaryEntries, doctors, explanations, patients, questions } from './schema';

async function insertDoctor(db, { name, email, password }) {
  const [doctor] = await db.insert(doctors).values({ name, email, passwordHash: bcrypt.hashSync(password, 10) }).returning();
  return doctor;
}

async function insertPatient(db, doctorId, p) {
  const [row] = await db
    .insert(patients)
    .values({ doctorId, name: p.name, phone: p.phone, language: p.language, abhaNumber: p.abhaNumber || null, consentAt: new Date() })
    .returning();
  return row;
}

async function insertApprovedVisit(db, { doctorId, patient, note, transcript, linkToken, visitedAt = new Date() }) {
  const [visit] = await db
    .insert(consultations)
    .values({
      patientId: patient.id,
      doctorId,
      transcript,
      draftNote: note,
      approvedNote: note,
      status: 'sent',
      processing: 'ready',
      approvedAt: visitedAt,
      sentAt: visitedAt,
      linkToken,
      createdAt: visitedAt,
    })
    .returning();
  await db.insert(explanations).values({
    consultationId: visit.id,
    language: patient.language,
    ...buildExplanation(note, patient.name),
    approvedAt: visitedAt,
  });
  return visit;
}

// Loads demo data only into an empty database, so real data is never touched.
export async function seedIfEmpty(db) {
  const [{ value }] = await db.select({ value: count() }).from(doctors);
  if (value > 0) return;

  const doctor = await insertDoctor(db, DEMO.doctor);
  const secondDoctor = await insertDoctor(db, DEMO.secondDoctor);

  const byKey = {};
  for (const p of DEMO.patients) byKey[p.key] = await insertPatient(db, doctor.id, p);
  // The same person registered at a second clinic.
  const diabetesAtSecond = await insertPatient(db, secondDoctor.id, DEMO.patients.find((p) => p.key === 'diabetes'));

  await db.insert(consultations).values({
    patientId: byKey.fever.id,
    doctorId: doctor.id,
    transcript: DEMO.feverTranscript,
    draftNote: DEMO.feverNote(),
    status: 'draft',
    processing: 'ready',
    linkToken: `demo-draft-${doctor.id.slice(0, 8)}`,
  });

  const approved = await insertApprovedVisit(db, {
    doctorId: doctor.id,
    patient: byKey.diabetes,
    note: DEMO.diabetesNote(),
    transcript: DEMO.diabetesTranscript,
    linkToken: DEMO.patientLinkToken,
  });

  const visitDoctors = { doctor: { id: doctor.id, patient: byKey.diabetes }, secondDoctor: { id: secondDoctor.id, patient: diabetesAtSecond } };
  for (const { doctor: seenBy, ...visit } of DEMO.pastVisits()) {
    const { id, patient } = visitDoctors[seenBy];
    await insertApprovedVisit(db, { doctorId: id, patient, ...visit });
  }

  // Extra approved visits for the fever patient, giving Dr. Asha's dashboard real history.
  for (const visit of DEMO.chartHistory()) {
    await insertApprovedVisit(db, { doctorId: doctor.id, patient: byKey.fever, ...visit });
  }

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
