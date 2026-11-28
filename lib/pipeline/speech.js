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

// Returns a stored audio ref, or null when the phone should read the text aloud itself.
export async function toSpeech(text, language) {
  const { result } = await chainFor('tts').run(
    (tts) => tts.synthesize({ text, language }),
    (tts) => tts.supports(language),
  );
  return result.browser ? null : putFile({ ...result, folder: 'speech' });
}
