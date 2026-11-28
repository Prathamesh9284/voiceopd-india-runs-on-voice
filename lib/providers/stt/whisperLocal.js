import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'whisper-local';
export const isConfigured = () => Boolean(getEnv().whisperUrl);

export async function transcribe({ buffer, mime }) {
  const { stt, fallbackLanguages } = getConfig();
  const form = new FormData();
  form.append('audio_file', new Blob([buffer], { type: mime }), 'audio');
  const url = `${getEnv().whisperUrl}/asr?encode=true&task=transcribe&output=json&language=${fallbackLanguages[0]}`;
  const res = await fetchWithTimeout(url, { method: 'POST', body: form }, stt.timeoutMs);
  return (await res.json()).text ?? '';
}
