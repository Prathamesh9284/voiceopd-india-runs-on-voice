import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach } from 'vitest';
import { resetDbForTests } from '@/lib/db/client';

const KEYS = [
  'DATABASE_URL', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'ELEVENLABS_API_KEY', 'CLOUDINARY_URL',
  'ELEVENLABS_VOICE_ID', 'ELEVENLABS_STT_MODEL', 'ELEVENLABS_TTS_MODEL',
  'WHISPER_URL', 'PIPER_URL', 'AI_PROVIDERS', 'STT_PROVIDERS', 'TTS_PROVIDERS', 'STORAGE_PROVIDERS',
];

beforeEach(() => {
  for (const key of KEYS) delete process.env[key];
  process.env.DATA_DIR = mkdtempSync(path.join(os.tmpdir(), 'voiceopd-'));
  process.env.PGLITE_DIR = 'memory://';
  process.env.SESSION_SECRET = 'test-secret';
  resetDbForTests();
});
