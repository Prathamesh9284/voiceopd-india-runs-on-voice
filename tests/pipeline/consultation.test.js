import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { approve, markSent, receiveRecording, startConsultation, updateNote, voiceEdit } from '@/lib/pipeline/consultation';
import { addDays, clinicToday } from '@/lib/domain/clinicDate';
import { DEMO } from '@/seed/demo-data';

async function demo(key) {
  const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
  const patient = (await q.listPatients(doctor.id)).find((p) => p.name === DEMO.patients.find((d) => d.key === key).name);
  return { doctorId: doctor.id, patient };
}

describe('consultation pipeline (no keys)', () => {
  it('refuses to start recording without patient consent', async () => {
    const { doctorId, patient } = await demo('fever');
    await q.setPatientConsent(patient.id, null);
    await expect(startConsultation(doctorId, patient.id)).rejects.toMatchObject({ code: 'consent_required' });
  });

  it('drafts the demo note from a mock recording', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    const drafted = await receiveRecording(doctorId, c.id, { audio: { buffer: Buffer.from('x'), mime: 'audio/webm' } });
    expect(drafted.processing).toBe('ready');
    expect(drafted.draftNote.medicines[0].name).toBe('Paracetamol 650 mg');
    expect(drafted.aiNotice).toBe('ai_mock');
  });

  it('puts typed text into advice when the mock AI cannot structure it', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    const drafted = await receiveRecording(doctorId, c.id, { text: 'Rest for two days.' });
    expect(drafted.draftNote.advice).toBe('Rest for two days.');
  });

  it('voice edit changes only what was asked', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    await receiveRecording(doctorId, c.id, { text: DEMO.feverTranscript });
    const edited = await voiceEdit(doctorId, c.id, { text: 'Change the duration to 5 days.' });
    expect(edited.draftNote.medicines[0].days).toBe('5');
    expect(edited.draftNote.diagnosis).toBe('Viral fever');
  });

  it('voice edit sets the follow-up from a spoken interval, counted from the clinic day', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    await receiveRecording(doctorId, c.id, { text: DEMO.feverTranscript });
    const edited = await voiceEdit(doctorId, c.id, { text: 'Come back after 2 days.' });
    expect(edited.draftNote.followUpDate).toBe(addDays(clinicToday().date, 2));
    expect(edited.draftNote).not.toHaveProperty('followUpInDays');
    expect(edited.draftNote.medicines[0].days).toBe('3');
  });

  it('approval creates the explanation; a later edit keeps the last approved version', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    await receiveRecording(doctorId, c.id, { text: DEMO.feverTranscript });
    const approved = await approve(doctorId, c.id);
    expect(approved.status).toBe('approved');
    const explanation = await q.approvedExplanation(approved);
    expect(explanation.language).toBe('en');
    expect(explanation.text).toContain('Paracetamol');
    expect(explanation.sections.diagnosis).toBe('Viral fever');
    // Timing, food and days are shown as the dose chart; the words keep only the amount.
    expect(explanation.sections.medicines).toEqual([{ name: 'Paracetamol 650 mg', instructions: '1 tablet' }]);
    expect(explanation.text).toContain('in the morning and at night, after food, for 3 days');
    expect(explanation.sections.warningSigns).toEqual(['fever above 102', 'breathless']);
    expect(explanation.sections.followUp).toMatch(/^Please come back on \d{1,2} \w+ \d{4}\.$/);

    const edited = await updateNote(doctorId, c.id, { ...approved.draftNote, advice: 'Changed' });
    expect(edited.status).toBe('draft');
    expect(edited.approvedNote.advice).toBe('Drink plenty of water and rest.');
  });

  it('can only be marked sent after approval', async () => {
    const { doctorId, patient } = await demo('fever');
    const c = await startConsultation(doctorId, patient.id);
    await expect(markSent(doctorId, c.id)).rejects.toMatchObject({ code: 'not_approved' });
  });
});
