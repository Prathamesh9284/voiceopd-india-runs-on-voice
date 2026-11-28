import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'piper-local';
export const isConfigured = () => Boolean(getEnv().piperUrl);
export const supports = (language) => getConfig().tts.piperLocal.languages.includes(language);

export async function synthesize({ text }) {
  const { tts } = getConfig();
  const res = await fetchWithTimeout(
    `${getEnv().piperUrl}/v1/audio/speech`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'tts-1', input: text, voice: tts.piperLocal.voice, response_format: 'mp3' }),
    },
    tts.timeoutMs,
  );
  return { buffer: Buffer.from(await res.arrayBuffer()), mime: 'audio/mpeg' };
}
