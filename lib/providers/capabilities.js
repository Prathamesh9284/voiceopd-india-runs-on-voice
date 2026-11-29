import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { chainFor } from './registry';
import { languages as elevenlabsLanguages } from './tts/elevenlabs';

// Patients may only pick languages we can actually speak back, as [{ code, name }]:
// whatever the ElevenLabs model supports, or English without ElevenLabs.
export async function speechLanguages() {
  if (chainFor('tts').isConfigured('elevenlabs')) return elevenlabsLanguages();
  const { fallbackLanguages, languageNames } = getConfig();
  return fallbackLanguages.map((code) => ({ code, name: languageNames[code] ?? code }));
}

export async function effectiveLanguage(requested) {
  const languages = await speechLanguages();
  return languages.some((l) => l.code === requested) ? requested : languages[0].code;
}

// code -> display name, covering both the live list and the fallback names.
export async function languageNameMap() {
  const live = Object.fromEntries((await speechLanguages()).map((l) => [l.code, l.name]));
  return { ...getConfig().languageNames, ...live };
}

export async function languageName(code) {
  return (await languageNameMap())[code] ?? code;
}

// Locale keys describing what is running in fallback mode, shown in the banner.
export function fallbackNotices() {
  const notices = [];
  const ai = chainFor('ai');
  if (!ai.isConfigured('openai') && !ai.isConfigured('gemini')) notices.push('fallback.ai');
  if (!chainFor('tts').isConfigured('elevenlabs')) notices.push('fallback.speech');
  if (!chainFor('storage').isConfigured('cloudinary')) notices.push('fallback.storage');
  if (!getEnv().databaseUrl) notices.push('fallback.db');
  return notices;
}
