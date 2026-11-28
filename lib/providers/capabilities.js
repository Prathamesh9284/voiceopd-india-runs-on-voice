import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { chainFor } from './registry';

// Patients may only pick languages we can actually speak back; without ElevenLabs that is English.
export function speechLanguages() {
  const config = getConfig();
  return chainFor('tts').isConfigured('elevenlabs') ? config.tts.elevenlabs.languages : config.fallbackLanguages;
}

export function effectiveLanguage(requested) {
  const languages = speechLanguages();
  return languages.includes(requested) ? requested : languages[0];
}

// Locale keys describing what is running in fallback mode, shown in the banner.
export function fallbackNotices() {
  const notices = [];
  const ai = chainFor('ai');
  if (!['openai', 'gemini', 'ollama'].some((id) => ai.isConfigured(id))) notices.push('fallback.ai');
  if (!chainFor('tts').isConfigured('elevenlabs')) notices.push('fallback.speech');
  if (!chainFor('storage').isConfigured('cloudinary')) notices.push('fallback.storage');
  if (!getEnv().databaseUrl) notices.push('fallback.db');
  return notices;
}
