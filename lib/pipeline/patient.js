import { getConfig } from '@/lib/config/app.config';
import * as q from '@/lib/db/queries';
import { patientMetrics } from '@/lib/db/metrics';
import { phoneKey } from '@/lib/domain/phone';
import { AppError, notFound, verifyRequired } from '@/lib/http/errors';
import { t } from '@/lib/i18n';
import { effectiveLanguage, languageName, speechLanguages } from '@/lib/providers/capabilities';
import { chainFor } from '@/lib/providers/registry';
import { fileUrl, putFile } from '@/lib/providers/storage';
import { answerSchema, diarySchema, explainSchema } from '@/lib/schemas';
import { generateJson } from './generateJson';
import { toSpeech, toText } from './speech';
import { checkWarnings } from './warnings';

async function linkContext(token) {
  const consultation = await q.getConsultationByToken(token);
  if (!consultation) throw notFound('Link');
  const patient = await q.getPatientById(consultation.patientId);
  return { consultation, patient, language: await effectiveLanguage(patient.language) };
}

// Only the verified phone's own links open, and only approved content is shown or used to answer.
async function approvedContext(token, phone) {
  const context = await linkContext(token);
  if (phoneKey(context.patient.phone) !== phone) throw verifyRequired();
  if (!context.consultation.approvedNote) {
    throw new AppError('not_ready', 'Your doctor has not shared instructions yet.', 409);
  }
  return context;
}

export async function verifyPhone(token, digits) {
  const { consultation, patient } = await linkContext(token);
  const { phoneCheckDigits, phoneCheckMaxAttempts } = getConfig().safety;
  if (consultation.lockedAt) throw new AppError('locked', 'This link is locked. Please contact your clinic.', 423);
  const phone = phoneKey(patient.phone);
  if (phone.slice(-phoneCheckDigits) === digits) {
    if (consultation.phoneFailCount) await q.updateConsultation(consultation.id, { phoneFailCount: 0 });
    return phone;
  }
  const failures = consultation.phoneFailCount + 1;
  const locked = failures >= phoneCheckMaxAttempts;
  await q.updateConsultation(consultation.id, { phoneFailCount: failures, lockedAt: locked ? new Date() : null });
  if (locked) throw new AppError('locked', 'Too many wrong tries. This link is now locked; please contact your clinic.', 423);
  throw new AppError('wrong_digits', "Those digits don't match. Please try again.", 401);
}

export async function portalView(token, phone) {
  const { consultation, patient } = await approvedContext(token, phone);
  // Serve the canonical explanation (the patient's effective language for this approval),
  // so a one-off language preview via /explain never changes what the portal loads by default.
  const baseLanguage = await effectiveLanguage(patient.language);
  const explanation =
    (await q.explanationFor(consultation.id, baseLanguage, consultation.approvedAt)) ?? (await q.latestExplanation(consultation.id));
  const { features } = getConfig();
  const questions = await q.listQuestions(consultation.id);
  return {
    patientName: patient.name,
    language: explanation.language,
    languages: await speechLanguages(),
    englishOnly: !chainFor('tts').isConfigured('elevenlabs'),
    features: { diary: features.diary },
    metrics: await patientMetrics(patient.id),
    explanation: { text: explanation.text, sections: explanation.sections, audioUrl: await fileUrl(explanation.audioRef) },
    questions: await Promise.all(
      questions.map(async (item) => ({
        id: item.id,
        text: item.text,
        outcome: item.outcome,
        answerText: item.answerText,
        answerAudioUrl: await fileUrl(item.answerAudioRef),
      })),
    ),
    diary: features.diary ? (await q.listDiary(patient.id)).map(({ id, transcript, createdAt }) => ({ id, transcript, createdAt })) : [],
  };
}

// Grouped by doctor, the doctor seen most recently first; visits are newest first.
export async function visitHistory(phone) {
  const rows = await q.listApprovedVisitsByPhone(phone);
  const byDoctor = new Map();
  for (const row of rows) {
    if (!byDoctor.has(row.doctorId)) byDoctor.set(row.doctorId, { doctorName: row.doctorName, visits: [] });
    byDoctor.get(row.doctorId).visits.push({ token: row.token, visitedAt: row.visitedAt, diagnosis: row.note.diagnosis });
  }
  return {
    patientName: rows[0]?.patientName ?? '',
    language: await effectiveLanguage(rows[0]?.language ?? 'en'),
    doctors: [...byDoctor.values()],
  };
}

// Explains an ALREADY-APPROVED note in a patient-chosen language. Caches one explanation
// row per (consultation, language, approvedAt) so re-approval invalidates stale audio.
// Arg order matches the other patient pipeline functions: (token, phone, ...).
export async function explainInLanguage(token, phone, requested) {
  const { consultation, patient } = await approvedContext(token, phone);
  const supported = await speechLanguages();
  const language = supported.some((l) => l.code === requested) ? requested : await effectiveLanguage(requested);

  const cached = await q.explanationFor(consultation.id, language, consultation.approvedAt);
  if (cached) {
    return { language, text: cached.text, sections: cached.sections, audioUrl: await fileUrl(cached.audioRef) };
  }
  const { data } = await generateJson(
    'explain',
    { note: consultation.approvedNote, language: await languageName(language), patientName: patient.name },
    explainSchema,
  );
  const row = await q.insertExplanation({
    consultationId: consultation.id,
    language,
    text: data.text,
    sections: data.sections,
    audioRef: await toSpeech(data.text, language),
    approvedAt: consultation.approvedAt,
  });
  return { language, text: row.text, sections: row.sections, audioUrl: await fileUrl(row.audioRef) };
}

async function answerFromNote(question, note, language, checkFailed) {
  if (checkFailed) return null;
  try {
    const { data } = await generateJson(
      'answer',
      { question, note, language: await languageName(language) },
      answerSchema,
    );
    return data.answered && data.answer?.trim() ? data.answer.trim() : null;
  } catch {
    return null;
  }
}

// Warning check first; only then answer from the note or save for the doctor.
export async function askQuestion(token, phone, input) {
  const { consultation, patient, language } = await approvedContext(token, phone);
  const text = await toText({ ...input, purpose: 'question' });
  const audioRef = input.audio ? await putFile({ ...input.audio, folder: 'questions' }) : null;
  const check = await checkWarnings(text, consultation.approvedNote);

  let outcome;
  let answerText;
  if (check.warning) {
    outcome = 'warning';
    answerText = t(language, 'patient.seekCare');
  } else {
    const answer = await answerFromNote(text, consultation.approvedNote, language, check.checkFailed);
    outcome = answer ? 'answered' : 'saved';
    answerText = answer ?? t(language, 'patient.savedForDoctor');
  }

  const answerAudioRef = await toSpeech(answerText, language);
  const question = await q.insertQuestion({
    consultationId: consultation.id,
    patientId: patient.id,
    audioRef,
    text,
    outcome,
    answerText,
    answerAudioRef,
  });
  if (check.warning) {
    await q.insertAlert({ patientId: patient.id, source: 'question', sourceId: question.id, reason: check.reason });
  }
  return { outcome, text, answerText, answerAudioUrl: await fileUrl(answerAudioRef), language };
}

export async function addDiaryEntry(token, phone, input) {
  if (!getConfig().features.diary) throw notFound('Diary');
  const { consultation, patient, language } = await approvedContext(token, phone);
  const transcript = await toText({ ...input, purpose: 'diary' });
  const audioRef = input.audio ? await putFile({ ...input.audio, folder: 'diary' }) : null;
  const check = await checkWarnings(transcript, consultation.approvedNote);

  let summary = transcript;
  let flags = { missedDose: false, worsening: false };
  try {
    ({ summary, flags } = (await generateJson('diary', { text: transcript }, diarySchema)).data);
  } catch {
    // The raw words still reach the doctor if summarising fails.
  }

  const entry = await q.insertDiaryEntry({ patientId: patient.id, audioRef, transcript, summary, flags, isWarning: check.warning });
  if (check.warning) {
    await q.insertAlert({ patientId: patient.id, source: 'diary', sourceId: entry.id, reason: check.reason });
  }
  const message = t(language, check.warning ? 'patient.seekCare' : 'patient.diarySaved');
  return { warning: check.warning, message, entry };
}
