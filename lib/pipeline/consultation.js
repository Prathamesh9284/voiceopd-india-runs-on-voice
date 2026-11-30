import { randomBytes } from 'node:crypto';
import { getConfig } from '@/lib/config/app.config';
import { clinicToday, resolveFollowUp } from '@/lib/domain/clinicDate';
import * as q from '@/lib/db/queries';
import { AppError, notFound } from '@/lib/http/errors';
import { effectiveLanguage, languageName } from '@/lib/providers/capabilities';
import { putFile, readFile } from '@/lib/providers/storage';
import { explainSchema, noteAiSchema, noteSchema } from '@/lib/schemas';
import { generateJson } from './generateJson';
import { toSpeech, toText } from './speech';

export async function getOwnedConsultation(doctorId, id) {
  const consultation = await q.getConsultation(doctorId, id);
  if (!consultation) throw notFound('Consultation');
  return consultation;
}

export async function startConsultation(doctorId, patientId) {
  const patient = await q.getPatient(doctorId, patientId);
  if (!patient) throw notFound('Patient');
  if (!patient.consentAt) {
    throw new AppError('consent_required', "Record the patient's consent before recording.", 409);
  }
  return q.insertConsultation({
    doctorId,
    patientId,
    linkToken: randomBytes(getConfig().safety.linkTokenBytes).toString('base64url'),
  });
}

// The recording is stored before any processing so a failure never loses it.
export async function receiveRecording(doctorId, id, input) {
  await getOwnedConsultation(doctorId, id);
  if (input.text) {
    await q.updateConsultation(id, { transcript: input.text, processing: 'drafting', lastError: null });
  } else {
    const audioRef = await putFile({ ...input.audio, folder: 'consultations' });
    await q.updateConsultation(id, { audioRef, audioMime: input.audio.mime, transcript: null, processing: 'recorded', lastError: null });
  }
  return processConsultation(doctorId, id);
}

// Resumable: an existing transcript means speech-to-text already succeeded.
export async function processConsultation(doctorId, id) {
  let consultation = await getOwnedConsultation(doctorId, id);
  try {
    if (!consultation.transcript) {
      if (!consultation.audioRef) throw new AppError('no_recording', 'Record the consultation first.', 409);
      consultation = await q.updateConsultation(id, { processing: 'transcribing' });
      const audio = { buffer: await readFile(consultation.audioRef), mime: consultation.audioMime };
      const transcript = await toText({ audio, purpose: 'consultation' });
      consultation = await q.updateConsultation(id, { transcript, processing: 'drafting' });
    }
    const { date: today, weekday } = clinicToday();
    const { data, provider } = await generateJson('note', { transcript: consultation.transcript, today, weekday }, noteAiSchema);
    return q.updateConsultation(id, {
      draftNote: noteSchema.parse(resolveFollowUp(data, today)),
      aiNotice: provider === 'mock' ? 'ai_mock' : null,
      processing: 'ready',
      lastError: null,
    });
  } catch (err) {
    await q.updateConsultation(id, { processing: 'failed', lastError: err.message });
    throw err;
  }
}

// Editing an approved note sends it back to draft; approvedNote is untouched,
// so the patient keeps the last approved version until re-approval.
export async function updateNote(doctorId, id, note) {
  await getOwnedConsultation(doctorId, id);
  return q.updateConsultation(id, { draftNote: noteSchema.parse(note), status: 'draft' });
}

export async function voiceEdit(doctorId, id, input) {
  const consultation = await getOwnedConsultation(doctorId, id);
  if (!consultation.draftNote) throw new AppError('no_note', 'There is no draft note to edit yet.', 409);
  const instruction = await toText({ ...input, purpose: 'edit' });
  const { date: today, weekday } = clinicToday();
  const { data } = await generateJson('edit', { instruction, note: consultation.draftNote, today, weekday }, noteAiSchema);
  return updateNote(doctorId, id, resolveFollowUp(data, today));
}

export async function approve(doctorId, id) {
  const consultation = await getOwnedConsultation(doctorId, id);
  if (!consultation.draftNote) throw new AppError('no_note', 'There is no draft note to approve.', 409);
  const note = noteSchema.parse(consultation.draftNote);
  const patient = await q.getPatient(doctorId, consultation.patientId);
  const requested = await effectiveLanguage(patient.language);
  const { data, provider } = await generateJson(
    'explain',
    { note, language: await languageName(requested), patientName: patient.name },
    explainSchema,
  );
  // The template fallback (no AI available) only writes English, so label and voice it as such.
  const language = provider === 'mock' ? getConfig().fallbackLanguages[0] : requested;
  const approvedAt = new Date();
  await q.insertExplanation({
    consultationId: id,
    language,
    text: data.text,
    sections: data.sections,
    audioRef: await toSpeech(data.text, language),
    approvedAt,
  });
  return q.updateConsultation(id, { approvedNote: note, status: 'approved', approvedAt });
}

export async function markSent(doctorId, id) {
  const consultation = await getOwnedConsultation(doctorId, id);
  if (consultation.status === 'draft') throw new AppError('not_approved', 'Approve the note before sharing it.', 409);
  return q.updateConsultation(id, { status: 'sent', sentAt: new Date() });
}

export async function unlockLink(doctorId, id) {
  await getOwnedConsultation(doctorId, id);
  return q.updateConsultation(id, { phoneFailCount: 0, lockedAt: null });
}
