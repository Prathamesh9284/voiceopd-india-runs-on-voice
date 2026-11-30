import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { fetchWithTimeout } from '@/lib/providers/http';

export const id = 'elevenlabs';
export const isConfigured = () => Boolean(getEnv().elevenlabsApiKey);

const headers = () => ({ 'xi-api-key': getEnv().elevenlabsApiKey });
let cache = null;

export function clearLanguageCache() {
  cache = null;
}

async function fetchModelLanguages({ baseUrl, model, languagesTimeoutMs }) {
  const res = await fetchWithTimeout(`${baseUrl}/models`, { headers: headers() }, languagesTimeoutMs);
  const found = (await res.json()).find((m) => m.model_id === model);
  if (!found?.languages?.length) throw new Error(`model "${model}" lists no languages`);
  return found.languages.map((l) => ({ code: l.language_id, name: l.name }));
}

// Keeps the allow-list's order, so its first entry (English) is the default language.
const allowedOnly = (languages, allowed) =>
  allowed.map((code) => languages.find((l) => l.code === code)).filter(Boolean);

// The allowed languages the configured model can speak, as [{ code, name }], read from ElevenLabs and cached.
// If ElevenLabs can't be reached, the configured list is used and the call is retried a few minutes later.
export async function languages() {
  const config = getConfig();
  const el = config.tts.elevenlabs;
  if (cache?.model === el.model && cache.expiresAt > Date.now()) return cache.value;

  let value;
  let minutes = el.languagesCacheMinutes;
  try {
    value = await fetchModelLanguages(el);
  } catch (err) {
    console.warn(`[voiceopd] ElevenLabs languages unavailable, using the configured list: ${err.message}`);
    value = el.languages.map((code) => ({ code, name: config.languageNames[code] ?? code }));
    minutes = el.languagesRetryMinutes;
  }
  value = allowedOnly(value, config.allowedLanguages);
  cache = { model: el.model, value, expiresAt: Date.now() + minutes * 60000 };
  return value;
}

export const supports = async (language) => (await languages()).some((l) => l.code === language);

export async function synthesize({ text }) {
  const { tts } = getConfig();
  const el = tts.elevenlabs;
  const res = await fetchWithTimeout(
    `${el.baseUrl}/text-to-speech/${el.voiceId}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, model_id: el.model, voice_settings: el.voiceSettings }),
    },
    tts.timeoutMs,
  );
  return { buffer: Buffer.from(await res.arrayBuffer()), mime: 'audio/mpeg' };
}
