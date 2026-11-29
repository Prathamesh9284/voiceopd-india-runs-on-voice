import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { phoneKey } from '@/lib/domain/phone';
import { explainInLanguage } from '@/lib/pipeline/patient';
import { DEMO } from '@/seed/demo-data';

const TOKEN = DEMO.patientLinkToken;
const PHONE = phoneKey(DEMO.patients.find((p) => p.key === 'diabetes').phone);

describe('explainInLanguage', () => {
  it('returns an explanation for an approved note in a supported language', async () => {
    const result = await explainInLanguage(TOKEN, PHONE, 'en');
    expect(result.text).toBeTruthy();
    expect(result.language).toBe('en');
  });

  it('caches one explanation row per (consultation, language, approvedAt)', async () => {
    const consultation = await q.getConsultationByToken(TOKEN);
    const before = await q.explanationFor(consultation.id, 'en', consultation.approvedAt);
    await explainInLanguage(TOKEN, PHONE, 'en');
    const after = await q.explanationFor(consultation.id, 'en', consultation.approvedAt);
    // The seed already created the English explanation at approval, so the id is stable.
    expect(after.id).toBe(before.id);
  });

  it('refuses to explain a note that is not approved', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const draftToken = `demo-draft-${doctor.id.slice(0, 8)}`;
    const draft = await q.getConsultationByToken(draftToken);
    const draftPatient = await q.getPatientById(draft.patientId);
    await expect(explainInLanguage(draftToken, phoneKey(draftPatient.phone), 'en')).rejects.toMatchObject({ code: 'not_ready' });
  });
});
