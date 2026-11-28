import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'elevenlabs';
export const isConfigured = () => Boolean(getEnv().elevenlabsApiKey);

// No language_code is sent: Scribe detects it, which handles mixed-language consultations.
export async function transcribe({ buffer, mime }) {
  const { stt } = getConfig();
  const form = new FormData();
  form.append('model_id', stt.elevenlabs.model);
  form.append('file', new Blob([buffer], { type: mime }), 'audio');
  const res = await fetchWithTimeout(
    'https://api.elevenlabs.io/v1/speech-to-text',
    { method: 'POST', headers: { 'xi-api-key': getEnv().elevenlabsApiKey }, body: form },
    stt.timeoutMs,
  );
  return (await res.json()).text ?? '';
}
