import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { speakerTurns } from '@/lib/domain/transcript';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'elevenlabs';
export const isConfigured = () => Boolean(getEnv().elevenlabsApiKey);

// No language_code is sent: Scribe detects it, which handles mixed-language consultations.
// Consultations are diarized so the note knows who said what; the other purposes
// (patient questions, diary, voice edits) have one speaker and stay plain text.
export async function transcribe({ buffer, mime, purpose }) {
  const { stt } = getConfig();
  const diarize = stt.elevenlabs.diarizePurposes.includes(purpose);
  const form = new FormData();
  form.append('model_id', stt.elevenlabs.model);
  form.append('file', new Blob([buffer], { type: mime }), 'audio');
  form.append('numbers_format', 'digits'); // "650 mg", not "six fifty mg"
  if (diarize) form.append('diarize', 'true');
  const res = await fetchWithTimeout(
    'https://api.elevenlabs.io/v1/speech-to-text',
    { method: 'POST', headers: { 'xi-api-key': getEnv().elevenlabsApiKey }, body: form },
    stt.timeoutMs,
  );
  const result = await res.json();
  return (diarize && speakerTurns(result.words)) || (result.text ?? '');
}
