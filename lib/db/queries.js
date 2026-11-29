import { and, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { getDb } from './client';
import { alerts, consultations, diaryEntries, doctors, explanations, patients, questions } from './schema';

const first = (rows) => rows[0];

export async function findDoctorByEmail(email) {
  const db = await getDb();
  return first(await db.select().from(doctors).where(eq(doctors.email, email.toLowerCase())));
}

export async function getDoctorById(doctorId) {
  const db = await getDb();
  return first(await db.select({ id: doctors.id, name: doctors.name, email: doctors.email }).from(doctors).where(eq(doctors.id, doctorId)));
}

export async function listPatients(doctorId) {
  const db = await getDb();
  return db.select().from(patients).where(eq(patients.doctorId, doctorId)).orderBy(desc(patients.createdAt));
}

export async function getPatient(doctorId, patientId) {
  const db = await getDb();
  return first(await db.select().from(patients).where(and(eq(patients.id, patientId), eq(patients.doctorId, doctorId))));
}

export async function getPatientById(patientId) {
  const db = await getDb();
  return first(await db.select().from(patients).where(eq(patients.id, patientId)));
}

// Doctor-scoped patient lookup by name or phone, for the header search. Blank -> [].
export async function searchPatients(doctorId, query) {
  const term = query.trim();
  if (!term) return [];
  const db = await getDb();
  const like = `%${term}%`;
  return db
    .select({ id: patients.id, name: patients.name, phone: patients.phone })
    .from(patients)
    .where(and(eq(patients.doctorId, doctorId), sql`(${patients.name} ilike ${like} or ${patients.phone} ilike ${like})`))
    .orderBy(desc(patients.createdAt))
    .limit(8);
}

export async function createPatient(doctorId, values) {
  const db = await getDb();
  return first(await db.insert(patients).values({ ...values, doctorId }).returning());
}

export async function setPatientConsent(patientId, consentAt) {
  const db = await getDb();
  return first(await db.update(patients).set({ consentAt }).where(eq(patients.id, patientId)).returning());
}

export async function listConsultations(doctorId, patientId) {
  const db = await getDb();
  return db
    .select()
    .from(consultations)
    .where(and(eq(consultations.doctorId, doctorId), eq(consultations.patientId, patientId)))
    .orderBy(desc(consultations.createdAt));
}

export async function getConsultation(doctorId, id) {
  const db = await getDb();
  return first(await db.select().from(consultations).where(and(eq(consultations.id, id), eq(consultations.doctorId, doctorId))));
}

export async function getConsultationByToken(token) {
  const db = await getDb();
  return first(await db.select().from(consultations).where(eq(consultations.linkToken, token)));
}

export async function insertConsultation(values) {
  const db = await getDb();
  return first(await db.insert(consultations).values(values).returning());
}

export async function updateConsultation(id, values) {
  const db = await getDb();
  return first(await db.update(consultations).set(values).where(eq(consultations.id, id)).returning());
}

export async function insertExplanation(values) {
  const db = await getDb();
  return first(await db.insert(explanations).values(values).returning());
}

export async function latestExplanation(consultationId) {
  const db = await getDb();
  return first(
    await db.select().from(explanations).where(eq(explanations.consultationId, consultationId)).orderBy(desc(explanations.createdAt)).limit(1),
  );
}

// The cached explanation for a given approved version in a given language, or undefined.
// Tying it to approvedAt means re-approval naturally invalidates old-language audio.
export async function explanationFor(consultationId, language, approvedAt) {
  const db = await getDb();
  return first(
    await db
      .select()
      .from(explanations)
      .where(and(eq(explanations.consultationId, consultationId), eq(explanations.language, language), eq(explanations.approvedAt, approvedAt)))
      .limit(1),
  );
}

// Approved visits for one person across all doctors, matched on the last 10 phone digits.
export async function listApprovedVisitsByPhone(phone) {
  const db = await getDb();
  return db
    .select({
      token: consultations.linkToken,
      visitedAt: consultations.createdAt,
      note: consultations.approvedNote,
      doctorId: doctors.id,
      doctorName: doctors.name,
      patientName: patients.name,
      language: patients.language,
    })
    .from(consultations)
    .innerJoin(patients, eq(consultations.patientId, patients.id))
    .innerJoin(doctors, eq(consultations.doctorId, doctors.id))
    .where(and(isNotNull(consultations.approvedNote), eq(sql`right(regexp_replace(${patients.phone}, '[^0-9]', '', 'g'), 10)`, phone)))
    .orderBy(desc(consultations.createdAt));
}

export async function insertQuestion(values) {
  const db = await getDb();
  return first(await db.insert(questions).values(values).returning());
}

export async function listQuestions(consultationId) {
  const db = await getDb();
  return db.select().from(questions).where(eq(questions.consultationId, consultationId)).orderBy(desc(questions.createdAt));
}

const doctorsPatientIds = (db, doctorId) => db.select({ id: patients.id }).from(patients).where(eq(patients.doctorId, doctorId));

export async function markQuestionSeen(doctorId, questionId) {
  const db = await getDb();
  return first(
    await db
      .update(questions)
      .set({ seenByDoctorAt: new Date() })
      .where(and(eq(questions.id, questionId), inArray(questions.patientId, doctorsPatientIds(db, doctorId))))
      .returning(),
  );
}

export async function insertDiaryEntry(values) {
  const db = await getDb();
  return first(await db.insert(diaryEntries).values(values).returning());
}

export async function listDiary(patientId) {
  const db = await getDb();
  return db.select().from(diaryEntries).where(eq(diaryEntries.patientId, patientId)).orderBy(desc(diaryEntries.createdAt));
}

export async function insertAlert(values) {
  const db = await getDb();
  return first(await db.insert(alerts).values(values).returning());
}

export async function listAlerts(doctorId) {
  const db = await getDb();
  return db
    .select({ alert: alerts, patientName: patients.name, patientId: patients.id })
    .from(alerts)
    .innerJoin(patients, eq(alerts.patientId, patients.id))
    .where(eq(patients.doctorId, doctorId))
    .orderBy(desc(alerts.createdAt));
}

export async function acknowledgeAlert(doctorId, alertId) {
  const db = await getDb();
  return first(
    await db
      .update(alerts)
      .set({ acknowledgedAt: new Date() })
      .where(and(eq(alerts.id, alertId), inArray(alerts.patientId, doctorsPatientIds(db, doctorId))))
      .returning(),
  );
}

// One read for the doctor dashboard: notes awaiting review, unacknowledged alerts, recent patients.
export async function dashboardSummary(doctorId) {
  const db = await getDb();
  const [pendingReviews, openAlerts, recentPatients] = await Promise.all([
    db
      .select({
        id: consultations.id,
        patientId: consultations.patientId,
        status: consultations.status,
        processing: consultations.processing,
        createdAt: consultations.createdAt,
      })
      .from(consultations)
      .where(and(eq(consultations.doctorId, doctorId), inArray(consultations.status, ['draft'])))
      .orderBy(desc(consultations.createdAt))
      .limit(5),
    db
      .select({ alert: alerts, patientName: patients.name, patientId: patients.id })
      .from(alerts)
      .innerJoin(patients, eq(alerts.patientId, patients.id))
      .where(and(eq(patients.doctorId, doctorId), isNull(alerts.acknowledgedAt)))
      .orderBy(desc(alerts.createdAt))
      .limit(5),
    db.select().from(patients).where(eq(patients.doctorId, doctorId)).orderBy(desc(patients.createdAt)).limit(5),
  ]);
  return { pendingReviews, openAlerts, recentPatients };
}

// What the doctor should see first at the next visit, then progress.
export async function nextVisitSummary(doctorId, patientId) {
  const db = await getDb();
  const [openAlerts, unanswered, diary] = await Promise.all([
    db.select().from(alerts).where(and(eq(alerts.patientId, patientId), isNull(alerts.acknowledgedAt))).orderBy(desc(alerts.createdAt)),
    db
      .select()
      .from(questions)
      .where(and(eq(questions.patientId, patientId), eq(questions.outcome, 'saved'), isNull(questions.seenByDoctorAt)))
      .orderBy(desc(questions.createdAt)),
    db.select().from(diaryEntries).where(eq(diaryEntries.patientId, patientId)).orderBy(desc(diaryEntries.createdAt)),
  ]);
  return {
    openAlerts,
    unanswered,
    missedDoses: diary.filter((entry) => entry.flags?.missedDose).length,
    diary,
  };
}
