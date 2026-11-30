import { AppError } from '@/lib/http/errors';
import { chainFor } from '@/lib/providers/registry';
import { putFile } from '@/lib/providers/storage';

// Typed text skips speech-to-text: that is the "type instead" path and the failure fallback.
export async function toText({ audio, text, purpose }) {
  if (text?.trim()) return text.trim();
  const { result } = await chainFor('stt').run((stt) => stt.transcribe({ ...audio, purpose }));
  if (!result.trim()) throw new AppError('empty_transcript', 'No speech was detected. Please try again or type instead.');
  return result.trim();
}

// Fixed replies ("please see a doctor", "saved for your doctor") repeat word for word, so their
// audio is made once per language and reused instead of paying for the same clip every time.
const fixedSpeech = new Map();

export async function toFixedSpeech(text, language) {
  const key = `${language}:${text}`;
  if (!fixedSpeech.has(key)) {
    const ref = await toSpeech(text, language);
    if (!ref) return null; // Not cached: a later call may reach the voice service.
    fixedSpeech.set(key, ref);
  }
  return fixedSpeech.get(key);
}

// Returns a stored audio ref, or null when the phone should read the text aloud itself.
export async function toSpeech(text, language) {
  const { result } = await chainFor('tts').run(
    (tts) => tts.synthesize({ text, language }),
    (tts) => tts.supports(language),
  );
  return result.browser ? null : putFile({ ...result, folder: 'speech' });
}
