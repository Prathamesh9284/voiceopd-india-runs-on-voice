import { describe, expect, it } from 'vitest';
import { effectiveLanguage, fallbackNotices, speechLanguages } from '@/lib/providers/capabilities';
import { chainFor } from '@/lib/providers/registry';
import { fileUrl, putFile, readFile } from '@/lib/providers/storage';
import { verifySignature } from '@/lib/providers/storage/local';

describe('registry with no keys', () => {
  it('uses mock AI, mock STT, browser TTS and local storage', () => {
    const active = (kind) => chainFor(kind).status().filter((p) => p.configured).map((p) => p.id);
    expect(active('ai')).toEqual(['mock']);
    expect(active('stt')).toEqual(['mock']);
    expect(active('tts')).toEqual(['browser']);
    expect(active('storage')).toEqual(['local']);
  });

  it('limits speech to English and reports the fallbacks', () => {
    expect(speechLanguages()).toEqual(['en']);
    expect(effectiveLanguage('hi')).toBe('en');
    expect(fallbackNotices()).toEqual(['fallback.ai', 'fallback.speech', 'fallback.storage', 'fallback.db']);
  });

  it('offers ElevenLabs languages once its key is set', () => {
    process.env.ELEVENLABS_API_KEY = 'real-key';
    expect(effectiveLanguage('hi')).toBe('hi');
  });

  it('rejects an unknown provider id in config', () => {
    process.env.AI_PROVIDERS = 'nope';
    expect(() => chainFor('ai')).toThrow('Unknown ai provider "nope"');
  });
});

describe('local storage', () => {
  it('stores, reads back and signs expiring URLs', async () => {
    const ref = await putFile({ buffer: Buffer.from('abc'), mime: 'audio/webm', folder: 'test' });
    expect((await readFile(ref)).toString()).toBe('abc');
    const url = new URL(await fileUrl(ref), 'http://x');
    const [exp, sig] = [url.searchParams.get('exp'), url.searchParams.get('sig')];
    expect(verifySignature(ref, exp, sig)).toBe(true);
    expect(verifySignature(ref, exp, 'tampered')).toBe(false);
    expect(verifySignature(ref, '1', sig)).toBe(false);
  });
});
