import { afterEach, describe, expect, it, vi } from 'vitest';
import * as q from '@/lib/db/queries';
import { phoneKey } from '@/lib/domain/phone';
import { approve, receiveRecording, startConsultation } from '@/lib/pipeline/consultation';
import { portalView } from '@/lib/pipeline/patient';
import { clearLanguageCache } from '@/lib/providers/tts/elevenlabs';
import { DEMO } from '@/seed/demo-data';

const NOTE = {
  diagnosis: 'Viral fever',
  icd10: ['B34.9'],
  medicines: [{ name: 'Paracetamol 650 mg', dose: '1 tablet', morning: true, night: true, afterFood: true, days: '3' }],
  advice: 'Rest.',
  warningSigns: ['breathless'],
  followUpDate: '',
};
const HINDI = {
  text: 'नमस्ते। आपको वायरल बुखार है।',
  sections: { diagnosis: 'वायरल बुखार', medicines: [{ name: 'Paracetamol 650 mg', instructions: 'दिन में दो बार' }], advice: 'आराम करें।', warningSigns: ['साँस फूलना'], followUp: '' },
};
const gemini = (body) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] }));

// Stand-ins for the real services. ElevenLabs v4 speaks English and Hindi and returns a tiny MP3.
// Gemini is busy (503) on its first explanation request, then answers in Hindi.
function fakeServices() {
  const models = [{ model_id: 'eleven_v4', languages: [{ language_id: 'en', name: 'English' }, { language_id: 'hi', name: 'Hindi' }] }];
  let busyOnce = true;
  const fetchMock = vi.fn(async (url, init) => {
    const target = String(url);
    if (target.endsWith('/models')) return new Response(JSON.stringify(models));
    if (target.includes('/text-to-speech/')) return new Response(new Uint8Array([1, 2, 3]));
    if (JSON.parse(init.body).systemInstruction.parts[0].text.includes('medical scribe')) return gemini(NOTE);
    if (busyOnce) {
      busyOnce = false;
      return new Response('{"error":{"code":503}}', { status: 503 });
    }
    return gemini(HINDI);
  });
  vi.stubGlobal('fetch', fetchMock);
  return () => fetchMock.mock.calls.filter(([url]) => String(url).includes('/text-to-speech/')).length;
}

describe('patient explanation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearLanguageCache();
  });

  it('is written in the patient language and voiced once at approval, even if Gemini is briefly busy; opening the page never regenerates it', async () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    process.env.GEMINI_API_KEY = 'real-key';
    const voiceCalls = fakeServices();
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const patient = (await q.listPatients(doctor.id)).find((p) => p.language === 'hi');

    const c = await startConsultation(doctor.id, patient.id);
    const drafted = await receiveRecording(doctor.id, c.id, { text: DEMO.feverTranscript });
    expect(drafted.draftNote.diagnosis).toBe('Viral fever');
    await approve(doctor.id, c.id);
    expect(voiceCalls()).toBe(1);

    const phone = phoneKey(patient.phone);
    const first = await portalView(c.linkToken, phone);
    await portalView(c.linkToken, phone);
    expect(first.language).toBe('hi');
    expect(first.explanation.text).toBe(HINDI.text);
    expect(first.explanation.audioUrl).toBeTruthy();
    expect(voiceCalls()).toBe(1);
  });

  it('labels the template fallback as English, since it cannot write other languages', async () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    fakeServices();
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const patient = (await q.listPatients(doctor.id)).find((p) => p.language === 'hi');
    const c = await startConsultation(doctor.id, patient.id);
    await receiveRecording(doctor.id, c.id, { text: DEMO.feverTranscript });
    const approved = await approve(doctor.id, c.id); // no AI key: the English template writes it
    expect((await q.approvedExplanation(approved)).language).toBe('en');
  });

  it('ignores explanations added after approval, such as an old patient-side language switch', async () => {
    const consultation = await q.getConsultationByToken(DEMO.patientLinkToken);
    await q.insertExplanation({
      consultationId: consultation.id,
      language: 'hi',
      text: 'नमस्ते',
      sections: null,
      audioRef: null,
      approvedAt: consultation.approvedAt,
    });
    const phone = phoneKey(DEMO.patients.find((p) => p.key === 'diabetes').phone);
    const view = await portalView(DEMO.patientLinkToken, phone);
    expect(view.language).toBe('en');
    expect(view.explanation.text).toContain('Metformin');
  });
});
