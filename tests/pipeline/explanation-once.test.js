import { afterEach, describe, expect, it, vi } from 'vitest';
import * as q from '@/lib/db/queries';
import { phoneKey } from '@/lib/domain/phone';
import { approve, receiveRecording, startConsultation } from '@/lib/pipeline/consultation';
import { portalView } from '@/lib/pipeline/patient';
import { clearLanguageCache } from '@/lib/providers/tts/elevenlabs';
import { DEMO } from '@/seed/demo-data';

// ElevenLabs stand-in: v4 speaks English and Hindi; every voice request returns a tiny MP3.
function fakeElevenLabs() {
  const models = [{ model_id: 'eleven_v4', languages: [{ language_id: 'en', name: 'English' }, { language_id: 'hi', name: 'Hindi' }] }];
  const fetchMock = vi.fn(async (url) =>
    String(url).endsWith('/models') ? new Response(JSON.stringify(models)) : new Response(new Uint8Array([1, 2, 3])),
  );
  vi.stubGlobal('fetch', fetchMock);
  return () => fetchMock.mock.calls.filter(([url]) => String(url).includes('/text-to-speech/')).length;
}

describe('patient explanation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearLanguageCache();
  });

  it('is written in the patient language and voiced once at approval; opening the page never regenerates it', async () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    const voiceCalls = fakeElevenLabs();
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
    expect(first.explanation.audioUrl).toBeTruthy();
    expect(voiceCalls()).toBe(1);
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
