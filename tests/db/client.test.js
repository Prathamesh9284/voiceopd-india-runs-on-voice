import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { DEMO } from '@/seed/demo-data';

describe('database', () => {
  it('migrates and seeds the demo doctor and patients on first use', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    expect(doctor.name).toBe(DEMO.doctor.name);
    const patients = await q.listPatients(doctor.id);
    expect(patients.map((p) => p.name).sort()).toEqual(DEMO.patients.map((p) => p.name).sort());
  });

  it('seeds an approved demo consultation reachable by its link', async () => {
    const consultation = await q.getConsultationByToken(DEMO.patientLinkToken);
    expect(consultation.status).toBe('sent');
    const explanation = await q.latestExplanation(consultation.id);
    expect(explanation.text).toContain('Metformin');
    expect(explanation.sections.diagnosis).toBe('Type 2 diabetes, follow-up');
  });
});
