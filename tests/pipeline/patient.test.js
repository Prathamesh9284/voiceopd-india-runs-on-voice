import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { startConsultation } from '@/lib/pipeline/consultation';
import { phoneKey } from '@/lib/domain/phone';
import { addDiaryEntry, askQuestion, portalView, verifyPhone, visitHistory } from '@/lib/pipeline/patient';
import { checkWarnings } from '@/lib/pipeline/warnings';
import { DEMO, DEMO_PATIENT_DIGITS } from '@/seed/demo-data';

const TOKEN = DEMO.patientLinkToken;
const PHONE = phoneKey(DEMO.patients.find((p) => p.key === 'diabetes').phone);

describe('patient portal (no keys)', () => {
  it('shows nothing before the doctor approves', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const [patient] = await q.listPatients(doctor.id);
    const c = await startConsultation(doctor.id, patient.id);
    await expect(portalView(c.linkToken, phoneKey(patient.phone))).rejects.toMatchObject({ code: 'not_ready' });
  });

  it('locks the link after three wrong phone checks', async () => {
    await expect(verifyPhone(TOKEN, '0000')).rejects.toMatchObject({ code: 'wrong_digits' });
    await expect(verifyPhone(TOKEN, '0000')).rejects.toMatchObject({ code: 'wrong_digits' });
    await expect(verifyPhone(TOKEN, '0000')).rejects.toMatchObject({ code: 'locked' });
    await expect(verifyPhone(TOKEN, DEMO_PATIENT_DIGITS)).rejects.toMatchObject({ code: 'locked' });
  });

  it('accepts the right digits', async () => {
    await expect(verifyPhone(TOKEN, DEMO_PATIENT_DIGITS)).resolves.toBe(PHONE);
    const view = await portalView(TOKEN, PHONE);
    expect(view.explanation.text).toContain('Metformin');
    expect(view.explanation.sections.medicines[0].name).toBe('Metformin 500 mg');
    expect(view.englishOnly).toBe(true);
  });

  it('a session cannot open a link for a different phone', async () => {
    await expect(portalView(TOKEN, phoneKey('9123456789'))).rejects.toMatchObject({ code: 'verify_required' });
  });

  it('lists approved visits for the phone across doctors, newest first', async () => {
    const history = await visitHistory(PHONE);
    expect(history.doctors.map((d) => d.doctorName)).toEqual([DEMO.doctor.name, DEMO.secondDoctor.name]);
    expect(history.doctors[0].visits.map((v) => v.token)).toEqual([TOKEN, 'demo-history-asha']);
    expect(history.doctors[1].visits.map((v) => v.token)).toEqual(['demo-history-vikram']);
    expect((await visitHistory(phoneKey('9123456789'))).doctors).toEqual([]);
  });

  it('a warning sign creates an alert and returns the seek-care message instead of an answer', async () => {
    const result = await askQuestion(TOKEN, PHONE, { text: 'I have chest pain since morning' });
    expect(result.outcome).toBe('warning');
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const alerts = await q.listAlerts(doctor.id);
    expect(alerts.some((a) => a.alert.reason === 'chest pain')).toBe(true);
  });

  it('answers only from the note, otherwise saves the question for the doctor', async () => {
    expect((await askQuestion(TOKEN, PHONE, { text: 'How long do I take metformin?' })).outcome).toBe('answered');
    expect((await askQuestion(TOKEN, PHONE, { text: 'Can I take it with milk?' })).outcome).toBe('saved');
  });

  it('flags a missed dose in the diary and catches the note warning signs', async () => {
    const missed = await addDiaryEntry(TOKEN, PHONE, { text: 'I forgot the night tablet.' });
    expect(missed.entry.flags.missedDose).toBe(true);
    const warning = await addDiaryEntry(TOKEN, PHONE, { text: 'Feeling dizzy today.' });
    expect(warning.warning).toBe(true);
  });

  it('treats an unavailable AI check as "save for doctor", never as safe', async () => {
    process.env.AI_PROVIDERS = 'openai';
    await expect(checkWarnings('mild headache', { warningSigns: [] })).resolves.toMatchObject({ warning: false, checkFailed: true });
    expect((await askQuestion(TOKEN, PHONE, { text: 'How long do I take metformin?' })).outcome).toBe('saved');
  });
});
