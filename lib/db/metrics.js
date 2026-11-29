import { and, desc, eq, gte, inArray, isNull, sql } from 'drizzle-orm';
import { followUpStatus, todayIso } from '@/lib/domain/followup';
import { languageNameMap } from '@/lib/providers/capabilities';
import { getDb } from './client';
import { alerts, consultations, diaryEntries, patients, questions } from './schema';

// UTC day string N days before now. Must match `day()` below, which also buckets in UTC,
// so chart keys and DB day-buckets line up regardless of the database session timezone.
const isoDaysAgo = (n) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

// A zero-filled [{ date, count }] series of length `days`, oldest first.
function zeroFilledSeries(rows, days) {
  const counts = new Map(rows.map((r) => [r.date, Number(r.count)]));
  return Array.from({ length: days }, (_, i) => {
    const date = isoDaysAgo(days - 1 - i);
    return { date, count: counts.get(date) ?? 0 };
  });
}

// Day bucket in UTC, so it matches isoDaysAgo() no matter the DB session timezone.
const day = (column) => sql`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;

// One batched read for the doctor dashboard charts + headline tiles.
export async function doctorMetrics(doctorId, days = 14) {
  const db = await getDb();
  const since = isoDaysAgo(days - 1);
  const [rows, statusRows, langRows, qRows, totalsRow, weekRow, pendingRow, alertRow] = await Promise.all([
    db
      .select({ date: day(consultations.createdAt), count: sql`count(*)` })
      .from(consultations)
      .where(and(eq(consultations.doctorId, doctorId), gte(day(consultations.createdAt), since)))
      .groupBy(day(consultations.createdAt)),
    db.select({ status: consultations.status, count: sql`count(*)` }).from(consultations).where(eq(consultations.doctorId, doctorId)).groupBy(consultations.status),
    db.select({ code: patients.language, count: sql`count(*)` }).from(patients).where(eq(patients.doctorId, doctorId)).groupBy(patients.language),
    db
      .select({ outcome: questions.outcome, count: sql`count(*)` })
      .from(questions)
      .innerJoin(patients, eq(questions.patientId, patients.id))
      .where(eq(patients.doctorId, doctorId))
      .groupBy(questions.outcome),
    db.select({ count: sql`count(*)` }).from(patients).where(eq(patients.doctorId, doctorId)),
    db
      .select({ count: sql`count(*)` })
      .from(consultations)
      .where(and(eq(consultations.doctorId, doctorId), gte(day(consultations.createdAt), isoDaysAgo(6)))),
    db.select({ count: sql`count(*)` }).from(consultations).where(and(eq(consultations.doctorId, doctorId), eq(consultations.status, 'draft'))),
    db
      .select({ count: sql`count(*)` })
      .from(alerts)
      .innerJoin(patients, eq(alerts.patientId, patients.id))
      .where(and(eq(patients.doctorId, doctorId), isNull(alerts.acknowledgedAt))),
  ]);

  const statusOf = (s) => Number(statusRows.find((r) => r.status === s)?.count ?? 0);
  const outcomeOf = (o) => Number(qRows.find((r) => r.outcome === o)?.count ?? 0);
  const names = await languageNameMap();

  return {
    totals: {
      patients: Number(totalsRow[0]?.count ?? 0),
      consultationsThisWeek: Number(weekRow[0]?.count ?? 0),
      pendingReviews: Number(pendingRow[0]?.count ?? 0),
      openAlerts: Number(alertRow[0]?.count ?? 0),
    },
    consultationsSeries: zeroFilledSeries(rows, days),
    noteStatus: { draft: statusOf('draft'), approved: statusOf('approved'), sent: statusOf('sent') },
    languageMix: langRows
      .filter((r) => r.code)
      .map((r) => ({ code: r.code, name: names[r.code] ?? r.code, count: Number(r.count) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    questionOutcomes: { answered: outcomeOf('answered'), saved: outcomeOf('saved'), warning: outcomeOf('warning') },
  };
}

const STATUS_ORDER = { overdue: 0, today: 1, upcoming: 2 };

// Follow-ups from notes currently shared with the patient (status approved or sent),
// overdue/today first then soonest upcoming. A note re-opened to 'draft' for editing is
// excluded even though its approvedNote is still stored, since it is no longer in effect.
export async function upcomingFollowUps(doctorId) {
  const db = await getDb();
  const rows = await db
    .select({ consultationId: consultations.id, patientId: consultations.patientId, patientName: patients.name, note: consultations.approvedNote })
    .from(consultations)
    .innerJoin(patients, eq(consultations.patientId, patients.id))
    .where(
      and(
        eq(consultations.doctorId, doctorId),
        inArray(consultations.status, ['approved', 'sent']),
        sql`${consultations.approvedNote} is not null`,
      ),
    );

  const today = todayIso();
  return rows
    .map((r) => ({ consultationId: r.consultationId, patientId: r.patientId, patientName: r.patientName, followUpDate: r.note?.followUpDate || '', status: followUpStatus(r.note?.followUpDate || '', today) }))
    .filter((r) => r.status)
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.followUpDate.localeCompare(b.followUpDate));
}

// Patient-side activity for the portal (read-only, no clinical claims).
export async function patientMetrics(patientId) {
  const db = await getDb();
  const [diaryRows, qCountRow, lastVisitRow] = await Promise.all([
    db.select({ date: day(diaryEntries.createdAt) }).from(diaryEntries).where(eq(diaryEntries.patientId, patientId)).orderBy(desc(diaryEntries.createdAt)),
    db.select({ count: sql`count(*)` }).from(questions).where(eq(questions.patientId, patientId)),
    db
      .select({ note: consultations.approvedNote, approvedAt: consultations.approvedAt })
      .from(consultations)
      .where(
        and(
          eq(consultations.patientId, patientId),
          inArray(consultations.status, ['approved', 'sent']),
          sql`${consultations.approvedNote} is not null`,
        ),
      )
      .orderBy(desc(consultations.approvedAt))
      .limit(1),
  ]);

  const last = lastVisitRow[0];
  const nextDate = last?.note?.followUpDate || '';
  const daysSinceVisit = last?.approvedAt ? Math.floor((Date.now() - new Date(last.approvedAt).getTime()) / 86400000) : null;
  return {
    diaryDates: diaryRows.map((r) => r.date),
    diaryCount: diaryRows.length,
    questionCount: Number(qCountRow[0]?.count ?? 0),
    daysSinceVisit,
    nextFollowUp: nextDate ? { date: nextDate, status: followUpStatus(nextDate) } : null,
  };
}
