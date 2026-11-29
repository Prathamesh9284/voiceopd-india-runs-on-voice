import { getConfig } from '@/lib/config/app.config';
import { AppError } from './errors';

export async function readJson(req, schema) {
  const body = await req.json().catch(() => {
    throw new AppError('bad_json', 'Request body must be JSON.');
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ');
    throw new AppError('invalid_input', message);
  }
  return parsed.data;
}

// Validates URL query params (a URLSearchParams) against a Zod schema, with the same
// invalid_input (400) shape as readJson, so GET routes never leak a raw ZodError as a 500.
export function readQuery(searchParams, schema) {
  const parsed = schema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ');
    throw new AppError('invalid_input', message);
  }
  return parsed.data;
}

// Voice steps accept either a recording or typed text (the "type instead" fallback).
export async function readInput(req) {
  const form = await req.formData().catch(() => {
    throw new AppError('bad_form', 'Send a recording or type your message.');
  });
  const text = form.get('text');
  if (typeof text === 'string' && text.trim()) return { text: text.trim() };

  const file = form.get('audio');
  if (!file || typeof file === 'string') throw new AppError('no_input', 'Send a recording or type your message.');
  const { audioMimeTypes, maxAudioBytes } = getConfig().limits;
  const mime = (file.type || '').split(';')[0];
  if (!audioMimeTypes.includes(mime)) throw new AppError('bad_audio', `Unsupported audio type: ${mime || 'unknown'}.`);
  if (file.size > maxAudioBytes) throw new AppError('audio_too_large', 'The recording is too large.', 413);
  return { audio: { buffer: Buffer.from(await file.arrayBuffer()), mime } };
}

export const isHttps = (req) => new URL(req.url).protocol === 'https:';
