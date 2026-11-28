import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'elevenlabs';
export const isConfigured = () => Boolean(getEnv().elevenlabsApiKey);
export const supports = (language) => getConfig().tts.elevenlabs.languages.includes(language);

export async function synthesize({ text }) {
  const { tts } = getConfig();
  const res = await fetchWithTimeout(
    `https://api.elevenlabs.io/v1/text-to-speech/${tts.elevenlabs.voiceId}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': getEnv().elevenlabsApiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: tts.elevenlabs.model }),
    },
    tts.timeoutMs,
  );
  return { buffer: Buffer.from(await res.arrayBuffer()), mime: 'audio/mpeg' };
}
