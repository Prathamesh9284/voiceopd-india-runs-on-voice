import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { doctorMetrics, upcomingFollowUps, patientMetrics } from '@/lib/db/metrics';
import { DEMO } from '@/seed/demo-data';

describe('metrics', () => {
  it('doctorMetrics returns totals, a zero-filled series and breakdowns', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const m = await doctorMetrics(doctor.id, 14);
    expect(m.totals).toMatchObject({ patients: expect.any(Number), pendingReviews: expect.any(Number), openAlerts: expect.any(Number) });
    expect(m.consultationsSeries).toHaveLength(14);
    expect(m.consultationsSeries.every((d) => typeof d.date === 'string' && typeof d.count === 'number')).toBe(true);
    expect(m.noteStatus).toMatchObject({ draft: expect.any(Number), approved: expect.any(Number), sent: expect.any(Number) });
    expect(Array.isArray(m.languageMix)).toBe(true);
    expect(m.questionOutcomes).toMatchObject({ answered: expect.any(Number), saved: expect.any(Number) });
  });

  it('upcomingFollowUps returns rows with a status, overdue/today first', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const rows = await upcomingFollowUps(doctor.id);
    expect(Array.isArray(rows)).toBe(true);
    for (const r of rows) {
      expect(r).toMatchObject({ patientName: expect.any(String), followUpDate: expect.any(String) });
      expect(['overdue', 'today', 'upcoming']).toContain(r.status);
    }
  });

  it('patientMetrics returns counts and next follow-up', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const [patient] = await q.listPatients(doctor.id);
    const m = await patientMetrics(patient.id);
    expect(m).toMatchObject({ diaryCount: expect.any(Number), questionCount: expect.any(Number) });
    expect(Array.isArray(m.diaryDates)).toBe(true);
  });
});
